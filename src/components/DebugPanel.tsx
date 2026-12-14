import { useRestaurantStatus } from '@/hooks/useRestaurantStatus';
import { formatBusinessHours, type BusinessHoursConfig } from '../utils/timeUtils';

interface DebugPanelProps {
    businessHours: BusinessHoursConfig | null;
    isVisible?: boolean;
}

export default function DebugPanel({ businessHours, isVisible = false }: DebugPanelProps) {
    const status = useRestaurantStatus(isVisible ? businessHours : null);
    if (!isVisible || !businessHours) return null;

    return (
        <div className="fixed bottom-4 right-4 bg-black/90 text-white p-4 rounded-lg text-xs max-w-sm z-50">
            <h3 className="font-bold mb-2">Debug - Status do Estabelecimento</h3>
            <div className="space-y-1">
                <div><strong>Horário de Brasília:</strong> {status.currentTime}</div>
                <div><strong>Dia:</strong> {status.currentDay}</div>
                <div><strong>Horário Local:</strong> {status.localTime}</div>
                <div><strong>Status:</strong>{' '}
                    <span className={status.isOpen ? 'text-green-400' : 'text-red-400'}>
                        {status.isOpen ? 'ABERTO' : 'FECHADO'}
                    </span>
                </div>
                <div><strong>Motivo:</strong> {status.reason}</div>
                {status.nextOpening && <div><strong>Próxima abertura:</strong> {status.nextOpening}</div>}
                {status.todayHours && (
                    <div>
                        <strong>Configuração do dia:</strong>
                        <div className="ml-2">
                            <div>Aberto: {status.todayHours.open ? 'Sim' : 'Não'}</div>
                            <div>Turnos: {formatBusinessHours(status.todayHours)}</div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
