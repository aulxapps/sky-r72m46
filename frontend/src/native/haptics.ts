import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

function isNative() {
  return Capacitor.isNativePlatform();
}

export function hapticForEvent(name: string) {
  if (!isNative()) return;
  const run = async () => {
    try {
      switch (name) {
        case 'click':
        case 'flaps':
        case 'gear':
        case 'wiper':
          await Haptics.impact({ style: ImpactStyle.Light });
          break;
        case 'engineStart':
        case 'liftoff':
        case 'ring':
          await Haptics.impact({ style: ImpactStyle.Medium });
          break;
        case 'touchdown':
        case 'success':
          await Haptics.notification({ type: NotificationType.Success });
          break;
        case 'crash':
          await Haptics.notification({ type: NotificationType.Error });
          break;
        case 'warning':
          await Haptics.impact({ style: ImpactStyle.Heavy });
          break;
        default:
          break;
      }
    } catch {
      // Haptics unavailable (simulator, permissions) — ignore.
    }
  };
  void run();
}
