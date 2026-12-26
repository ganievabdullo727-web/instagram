// web-push худаш type надорад. Ин ҷо танҳо он чизе, ки мо истифода мебарем.
declare module 'web-push' {
  export class WebPushError extends Error {
    statusCode: number
  }
  export function sendNotification(
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: string,
    options: { vapidDetails: { subject: string; publicKey: string; privateKey: string } },
  ): Promise<unknown>
}
