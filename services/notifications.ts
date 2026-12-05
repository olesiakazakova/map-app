import * as Notifications from 'expo-notifications';
import type {
  ActiveNotification,
  MapMarkerData,
  PermissionRequestResult,
} from '../types';


export const PROXIMITY_THRESHOLD = 100; 

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, 
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});


export async function requestNotificationPermissions(): Promise<PermissionRequestResult> {
  let { status, canAskAgain } = await Notifications.getPermissionsAsync();

  if (status !== 'granted') {
    ({ status, canAskAgain } = await Notifications.requestPermissionsAsync());
  }

  if (status === 'granted') return 'granted';
  return canAskAgain ? 'denied' : 'blocked';
}


export class NotificationManager {
  private activeNotifications: Map<string, ActiveNotification>;

  constructor() {
    this.activeNotifications = new Map();
  }

  async showNotification(marker: MapMarkerData): Promise<void> {
    if (this.activeNotifications.has(marker.id)) {
      return; 
    }

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Вы рядом с меткой!',
          body: `Вы находитесь рядом с сохранённой точкой «${marker.title}».`,
          data: { markerId: marker.id },
        },
        trigger: null, 
      });

      this.activeNotifications.set(marker.id, {
        markerId: marker.id,
        notificationId,
        timestamp: Date.now(),
      });
    } catch (error) {
      console.warn('Не удалось показать уведомление:', error);
    }
  }

  async removeNotification(markerId: string): Promise<void> {
    const notification = this.activeNotifications.get(markerId);
    if (!notification) return;

    try {
      await Notifications.dismissNotificationAsync(
        notification.notificationId
      );
    } catch (error) {
      console.warn('Не удалось снять уведомление:', error);
    } finally {
      this.activeNotifications.delete(markerId);
    }
  }


  has(markerId: string): boolean {
    return this.activeNotifications.has(markerId);
  }

  async clearAll(): Promise<void> {
    for (const markerId of Array.from(this.activeNotifications.keys())) {
      await this.removeNotification(markerId);
    }
  }
}
