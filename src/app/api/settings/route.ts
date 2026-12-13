import { revalidateTag } from 'next/cache';
import { isThemeMode, themeLabels } from '@/lib/seasonalTheme';
import { themeCacheTag } from '@/lib/seasonalThemeServer';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dns from 'dns';
import { isRestaurantOpen } from '../../../utils/timeUtils';
import type { BusinessHoursConfig } from '../../../utils/timeUtils';
import { requireAdmin } from '@/lib/adminSession';
import { normalizeWhatsAppNumber } from '@/utils/whatsapp';
import { Settings } from '@/lib/settingsModel';

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) throw new Error('Por favor, defina a variável de ambiente MONGODB_URI');

if (process.env.NODE_ENV === 'development' && MONGODB_URI.startsWith('mongodb+srv://')) {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
}

declare global {
    var mongoose: { conn: typeof import('mongoose') | null; promise: Promise<typeof import('mongoose')> | null } | undefined;
}

let cached = global.mongoose ?? (global.mongoose = { conn: null, promise: null });

async function connectDB() {
    if (cached.conn) return cached.conn;
    if (!cached.promise) {
        cached.promise = mongoose.connect(MONGODB_URI!, { bufferCommands: false }).then(m => m);
    }
    try {
        cached.conn = await cached.promise;
    } catch (e) {
        cached.promise = null;
        throw e;
    }
    return cached.conn;
}

export async function GET() {
    try {
        await connectDB();
        const settings = await Settings.findOne() || await Settings.create({});
        const isOpen = isRestaurantOpen(settings.businessHours as BusinessHoursConfig);

        // Não expõe adminPassword na resposta
        const doc = settings.toObject();
        const { adminPassword: _pw, ...safeData } = doc;
        return NextResponse.json({ success: true, data: { ...safeData, isOpen } }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
        console.error('Erro ao buscar configurações:', error);
        return NextResponse.json({ success: false, message: 'Erro ao buscar configurações' }, { status: 500 });
    }
}

async function saveSettings(request: Request) {
    const denied = await requireAdmin(request);
    if (denied) return denied;
    try {
        await connectDB();
        const body = await request.json();
        const { seasonalTheme, deliveryFees, businessHours, allowHalfAndHalf, pixKey, pixKeyEnabled, whatsappNumber } = body;
        if (seasonalTheme !== undefined && !isThemeMode(seasonalTheme)) {
            return NextResponse.json({ success: false, message: themeLabels.invalid }, { status: 400 });
        }
        // The appearance card saves independently of the other fields and their defaults.
        if (seasonalTheme !== undefined && Object.keys(body).length === 1) {
            const result = await Settings.updateOne({}, { $set: { seasonalTheme } }, { runValidators: true });
            if (!result.matchedCount) {
                return NextResponse.json({ success: false, message: themeLabels.error }, { status: 404 });
            }
            revalidateTag(themeCacheTag, { expire: 0 });
            return NextResponse.json({ success: true, data: { seasonalTheme } });
        }
        const normalizedWhatsApp = typeof whatsappNumber === 'string' ? normalizeWhatsAppNumber(whatsappNumber) : null;
        if (whatsappNumber !== undefined && !normalizedWhatsApp) return NextResponse.json({ success: false, message: 'Informe um WhatsApp brasileiro válido com DDD.' }, { status: 400 });
        if (deliveryFees !== undefined && (!Array.isArray(deliveryFees) || deliveryFees.some(fee => typeof fee?.neighborhood !== 'string' || !fee.neighborhood.trim() || typeof fee.fee !== 'number' || !Number.isFinite(fee.fee) || fee.fee < 0))) return NextResponse.json({ success: false, message: 'Taxas de entrega inválidas.' }, { status: 400 });
        if (pixKey !== undefined && (typeof pixKey !== 'string' || pixKey.trim().length > 200)) return NextResponse.json({ success: false, message: 'Chave PIX inválida.' }, { status: 400 });
        if (pixKeyEnabled !== undefined && typeof pixKeyEnabled !== 'boolean') return NextResponse.json({ success: false, message: 'Configuração de PIX inválida.' }, { status: 400 });
        if (allowHalfAndHalf !== undefined && typeof allowHalfAndHalf !== 'boolean') return NextResponse.json({ success: false, message: 'Configuração inválida.' }, { status: 400 });
        if (businessHours !== undefined && (!businessHours || typeof businessHours !== 'object' || Object.values(businessHours).some(day => !day || typeof day !== 'object' || typeof (day as { open?: unknown }).open !== 'boolean' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(String((day as { start?: unknown }).start)) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(String((day as { end?: unknown }).end))))) return NextResponse.json({ success: false, message: 'Horários inválidos.' }, { status: 400 });

        let settings = await Settings.findOne();
        if (!settings) {
            settings = await Settings.create({ seasonalTheme, deliveryFees, businessHours, allowHalfAndHalf, pixKey: pixKey?.trim(), pixKeyEnabled, ...(normalizedWhatsApp ? { whatsappNumber: normalizedWhatsApp } : {}) });
        } else {
            // Atualiza apenas os campos enviados; não toca em isOpen (calculado) nem adminPassword
            if (seasonalTheme !== undefined) settings.seasonalTheme = seasonalTheme;
            if (businessHours !== undefined) settings.businessHours = businessHours;
            if (deliveryFees !== undefined) settings.deliveryFees = deliveryFees;
            if (pixKey !== undefined) settings.pixKey = pixKey.trim();
            if (pixKeyEnabled !== undefined) settings.pixKeyEnabled = pixKeyEnabled;
            if (normalizedWhatsApp) settings.whatsappNumber = normalizedWhatsApp;
            if (allowHalfAndHalf !== undefined) settings.allowHalfAndHalf = allowHalfAndHalf;
            settings.lastUpdated = new Date();
            await settings.save();
        }
        if (seasonalTheme !== undefined) revalidateTag(themeCacheTag, { expire: 0 });
        const { adminPassword: _pw, ...safeData } = settings.toObject();
        return NextResponse.json({ success: true, data: safeData });
    } catch (error) {
        console.error('Erro ao atualizar configurações:', error);
        return NextResponse.json({ success: false, message: 'Erro ao atualizar configurações' }, { status: 500 });
    }
}

export const POST = saveSettings;
export const PUT = saveSettings;
