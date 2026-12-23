# Account and passkeys

Sign in with a passkey saved on your device or in your password manager. There is no password or email reset link.

## Personal settings {#preferences}

Choose English or Spanish and a light, dark or system theme. Open your account to manage passkeys, [notifications](devices.md), your personal [webhook](webhooks.md) or [community membership](members.md).

## Add or remove a passkey {#keys}

Choose **Add passkey**, confirm your identity and select this device or another device. Give the key a name of up to 60 characters. For another device, open the private link or scan the QR code there. The link works once for 15 minutes. Creating a new link cancels the previous one.

Review recent changes under **Security history**. Check creation and last-use dates before renaming or removing a key. Add a replacement before deleting the last one. Removal signs out your other devices.

## Recover access {#recovery}

Try a synced key or your browser’s cross-device sign-in first. If all keys are lost, start recovery on the sign-in screen. Keep the tab open and contact the server operator through a trusted channel.

The operator must verify your identity and the request before running this example with your account email and current reference. Approval lets the requesting browser replace your passkeys.

```sh
docker compose exec ground ground recovery:approve person@example.com 7KQ-M4P
```

Requests expire after one hour. Finish creating your new passkey in the original browser. A community admin cannot approve recovery from the web app.
