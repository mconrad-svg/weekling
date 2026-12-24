import { LocalNotifications as N } from '@capacitor/local-notifications';
const CHANNEL = 'reminders';
export const allowed = async () => (await N.checkPermissions()).display === 'granted';
export const allow = async () => (await N.requestPermissions()).display === 'granted';
export async function clear(shown) { const { notifications } = await N.getPending(); if (notifications.length) await N.cancel({ notifications: notifications.map(n => ({ id: n.id })) }); if (shown) await N.removeAllDeliveredNotifications(); }
export async function setAll(list) {
  await N.createChannel({ id: CHANNEL, name: 'Reminders', importance: 4, visibility: 0 }).catch(() => {}); // Android only; hides the text on a locked screen
  await clear();
  if (list.length) await N.schedule({ notifications: list.map(r => ({ id: r.id, title: r.title, body: r.body, channelId: CHANNEL, smallIcon: 'ic_stat_weekling', iconColor: '#0d4548', isExactNotification: false, schedule: { at: r.at, allowWhileIdle: true }, extra: { week: r.week } })) });
}
export const onOpen = f => N.addListener('localNotificationActionPerformed', e => f(e.notification?.extra?.week));
