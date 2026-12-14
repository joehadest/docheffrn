import { themeModes } from './seasonalTheme';
import mongoose from 'mongoose';
import { DEFAULT_WHATSAPP_NUMBER } from '@/utils/whatsapp';

const slotSchema = new mongoose.Schema({
    start: { type: String, required: true },
    end: { type: String, required: true },
}, { _id: false });

const dailyHours = {
    open: { type: Boolean, default: false },
    slots: { type: [slotSchema], default: undefined },
    // Leitura dos documentos antigos, sem preencher slots ao hidratar.
    start: String,
    end: String,
};

const settingsSchema = new mongoose.Schema({
    seasonalTheme: { type: String, enum: themeModes, default: 'off' },
    whatsappNumber: { type: String, default: DEFAULT_WHATSAPP_NUMBER },
    allowHalfAndHalf: { type: Boolean, default: false },
    isOpen: { type: Boolean, default: false },
    businessHours: {
        monday: dailyHours,
        tuesday: dailyHours,
        wednesday: dailyHours,
        thursday: dailyHours,
        friday: dailyHours,
        saturday: dailyHours,
        sunday: dailyHours,
    },
    deliveryFees: [{
        neighborhood: { type: String, required: true },
        fee: { type: Number, required: true, min: 0 },
    }],
    adminPassword: { type: String, default: 'admin123' },
    pixKey: { type: String, default: '' },
    // Falso = PIX cobrado na entrega (maquininha); a chave não vai na mensagem.
    pixKeyEnabled: { type: Boolean, default: true },
    lastUpdated: { type: Date, default: Date.now },
});

// Recover a model compiled by an older route during development hot reload.
const requiredPaths = ['seasonalTheme', 'whatsappNumber', 'pixKeyEnabled', 'businessHours.monday.slots'];
if (mongoose.models.Settings && requiredPaths.some(path => !mongoose.models.Settings.schema.path(path))) {
    mongoose.deleteModel('Settings');
}

// Every route uses the same model, including the login route that runs first.
export const Settings = mongoose.models.Settings || mongoose.model('Settings', settingsSchema);
