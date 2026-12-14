export const weekdays = [
    'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
] as const;
export type Weekday = typeof weekdays[number];
export const dayNames: Record<Weekday, string> = {
    sunday: 'Domingo', monday: 'Segunda-feira', tuesday: 'Terça-feira',
    wednesday: 'Quarta-feira', thursday: 'Quinta-feira', friday: 'Sexta-feira', saturday: 'Sábado',
};

export interface BusinessSlot {
    start: string;
    end: string;
}

export interface BusinessHours {
    open: boolean;
    slots?: BusinessSlot[];
    /** Documentos anteriores à inclusão dos turnos. */
    start?: string;
    end?: string;
}

export type BusinessHoursConfig = Partial<Record<Weekday, BusinessHours>>;
export type WeeklySchedule = Record<Weekday, { open: boolean; slots: BusinessSlot[] }>;
type Schedule = BusinessHoursConfig | null | undefined;

const timeZone = 'America/Sao_Paulo';
const clock = new Intl.DateTimeFormat('pt-BR', {
    timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
});
const weekday = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' });
const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;
export const maxSlots = 3;

export function getCurrentTimeUTC(now = new Date()): string {
    return clock.format(now);
}

export function getCurrentDayOfWeek(now = new Date()): Weekday {
    return weekday.format(now).toLowerCase() as Weekday;
}

/** O formato legado também pode conter hora sem zero inicial ou segundos. */
export function parseTimeToMinutes(time: string | undefined | null): number | null {
    if (typeof time !== 'string') return null;
    const match = time.trim().match(/^(\d{1,2}):([0-5]\d)(?::[0-5]\d)?$/);
    if (!match || Number(match[1]) > 23) return null;
    return Number(match[1]) * 60 + Number(match[2]);
}

export function getCurrentMinutesInSaoPaulo(now = new Date()): number {
    return parseTimeToMinutes(getCurrentTimeUTC(now))!;
}

function legacyTime(time: string): string {
    const minutes = parseTimeToMinutes(time);
    if (minutes === null) return '';
    return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
}

export function getBusinessSlots(day?: BusinessHours): BusinessSlot[] {
    if (Array.isArray(day?.slots) && day.slots.length) return day.slots;
    if (!day?.start || !day.end) return [];
    return [{ start: legacyTime(day.start), end: legacyTime(day.end) }];
}

export function toSlotSchedule(hours: BusinessHoursConfig): BusinessHoursConfig {
    return Object.fromEntries(Object.entries(hours).map(([day, config]) => [
        day, { open: config.open, slots: getBusinessSlots(config).map(({ start, end }) => ({ start, end })) },
    ]));
}

export function formatBusinessHours(day?: BusinessHours): string {
    if (!day?.open) return 'Fechado';
    return getBusinessSlots(day).filter(slot => slot.start && slot.end)
        .map(slot => `${slot.start} – ${slot.end}`).join(' · ') || 'Fechado';
}

/** Validação compartilhada pelo formulário e pela rota. A ordem é a de início dos turnos. */
export function validateBusinessHours(hours: unknown): string | null {
    if (!hours || typeof hours !== 'object' || Array.isArray(hours) || !Object.keys(hours).length) {
        return 'Informe os horários de funcionamento.';
    }
    for (const [key, day] of Object.entries(hours)) {
        if (!weekdays.includes(key as Weekday) || !day || typeof day.open !== 'boolean') {
            return 'Dia ou situação de funcionamento inválida.';
        }
        const name = dayNames[key as Weekday];
        // Aceita clientes antigos, mas campos presentes em slots nunca são ignorados.
        const slots = day.slots === undefined ? [day] : day.slots;
        if (!Array.isArray(slots) || !slots.length || slots.length > maxSlots) {
            return `${name}: informe de 1 a ${maxSlots} turnos.`;
        }
        for (let i = 0; i < slots.length; i++) {
            const slot = slots[i];
            if (typeof slot?.start !== 'string' || typeof slot?.end !== 'string'
                || !validTime.test(slot.start) || !validTime.test(slot.end)) {
                return `${name}, turno ${i + 1}: informe abertura e fechamento no formato HH:MM.`;
            }
            if (slot.start === slot.end) {
                return `${name}, turno ${i + 1}: abertura e fechamento não podem ser iguais.`;
            }
            if (slot.end < slot.start && i !== slots.length - 1) {
                return `${name}: somente o último turno pode terminar no dia seguinte.`;
            }
            if (i && slot.start < slots[i - 1].end) {
                return `${name}: coloque os turnos em ordem, sem sobreposição.`;
            }
        }
    }

    const schedule = hours as BusinessHoursConfig;
    for (const [index, key] of weekdays.entries()) {
        const tomorrow = weekdays[(index + 1) % 7];
        if (!schedule[key]?.open || !schedule[tomorrow]?.open) continue;
        const last = getBusinessSlots(schedule[key]).at(-1);
        const first = getBusinessSlots(schedule[tomorrow])[0];
        if (last && first && last.end < last.start && first.start < last.end) {
            return `O último turno de ${dayNames[key].toLowerCase()} se sobrepõe ao de ${dayNames[tomorrow].toLowerCase()}.`;
        }
    }
    return null;
}

const minutesPerDay = 24 * 60;

function intervals(day?: BusinessHours) {
    if (!day?.open) return [];
    return getBusinessSlots(day).flatMap(slot => {
        const start = parseTimeToMinutes(slot.start);
        const end = parseTimeToMinutes(slot.end);
        if (start === null || end === null || start === end) return [];
        return [{ start, end: end < start ? end + minutesPerDay : end, label: slot.start }];
    });
}

// A madrugada pertence ao dia em que o turno começou. O fechamento encerra o turno.
function isNowWithinBusinessSlot(day: BusinessHours | undefined, minutes: number): boolean {
    return intervals(day).some(slot => minutes >= slot.start && minutes < slot.end);
}

function currentSchedule(hours: Schedule, now: Date) {
    const currentDay = getCurrentDayOfWeek(now);
    const yesterday = weekdays[(weekdays.indexOf(currentDay) + 6) % 7];
    const minutes = getCurrentMinutesInSaoPaulo(now);
    const todayHours = hours?.[currentDay];
    const yesterdayHours = hours?.[yesterday];
    const isOpen = isNowWithinBusinessSlot(todayHours, minutes)
        || isNowWithinBusinessSlot(yesterdayHours, minutes + minutesPerDay);
    return { currentDay, todayHours, yesterdayHours, minutes, isOpen };
}

export function isRestaurantOpen(hours: Schedule, now = new Date()): boolean {
    return currentSchedule(hours, now).isOpen;
}

function findNextOpening(hours: Schedule, today: Weekday, minutes: number) {
    if (!hours) return null;
    // Inclui o mesmo dia na próxima semana quando só há um dia aberto.
    for (let offset = 0; offset <= 7; offset++) {
        const day = weekdays[(weekdays.indexOf(today) + offset) % 7];
        const next = intervals(hours[day]).find(slot => offset > 0 || slot.start > minutes);
        if (!next) continue;
        const when = offset === 0 ? 'hoje' : offset === 1 ? 'amanhã' : dayNames[day].toLowerCase();
        return { when, time: next.label };
    }
    return null;
}

export function getRestaurantStatus(hours: Schedule, now = new Date()) {
    const { currentDay, todayHours, yesterdayHours, minutes, isOpen } = currentSchedule(hours, now);
    const next = isOpen ? null : findNextOpening(hours, currentDay, minutes);
    const nextOpening = next ? `${next.when} às ${next.time}` : null;
    const today = intervals(todayHours);
    const hasClosed = today.some(slot => slot.end <= minutes)
        || intervals(yesterdayHours)
            .some(slot => slot.end >= minutesPerDay && slot.end <= minutesPerDay + minutes);

    let reason = 'Aberto';
    if (!isOpen) {
        if (!hours) reason = 'Sem horários';
        else if (!todayHours) reason = 'Dia não configurado';
        else if (!todayHours.open) reason = 'Dia marcado como fechado';
        else if (!today.length) reason = 'Horário inválido';
        else if (next?.when !== 'hoje') reason = 'Já fechou';
        else reason = hasClosed ? 'Intervalo entre turnos' : 'Ainda não abriu';
    }

    const openingLabel = next?.when === 'hoje'
        ? `${hasClosed ? 'Volta' : 'Abre'} às ${next.time}`
        : nextOpening ? `Abre ${nextOpening}` : null;

    return {
        currentTime: getCurrentTimeUTC(now), currentDay,
        localTime: now.toLocaleString('pt-BR', { timeZone }), utcTime: now.toISOString(),
        todayHours, isOpen, reason, nextOpening, openingLabel,
    };
}
