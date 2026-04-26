// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — SMS Service (OFFLINE CRITICAL)
// Uses expo-sms — sends via Android's native SmsManager
// Works with NO internet connection
// ─────────────────────────────────────────────────────────────────────────────

import * as SMS from 'expo-sms';

export interface SmsResult {
  sent: boolean;
  error?: string;
}

/**
 * Build the emergency SMS body with Google Maps link
 */
export function buildSosMessage(
  lat: number,
  lng: number,
  userName?: string,
  bloodGroup?: string,
  medicalInfo?: string
): string {
  const mapsLink = `https://maps.google.com/?q=${lat},${lng}`;

  let message = `🚨 EMERGENCY! I need help.\n📍 Location: ${mapsLink}`;

  if (userName) {
    message += `\n\n👤 Name: ${userName}`;
  }
  if (bloodGroup) {
    message += `\n🩸 Blood Group: ${bloodGroup}`;
  }
  if (medicalInfo) {
    message += `\n⚕️ Medical Info: ${medicalInfo}`;
  }

  message += `\n\n⚡ Sent via MAVERICKS SOS`;

  return message;
}

/**
 * Send SOS SMS to all emergency contacts.
 * This works even when there is NO internet connection.
 */
export async function sendSosSMS(
  phoneNumbers: string[],
  message: string
): Promise<SmsResult> {
  if (!phoneNumbers || phoneNumbers.length === 0) {
    return { sent: false, error: 'No emergency contacts configured.' };
  }

  try {
    const isAvailable = await SMS.isAvailableAsync();

    if (!isAvailable) {
      return {
        sent: false,
        error: 'SMS is not available on this device. No SIM card detected.',
      };
    }

    const { result } = await SMS.sendSMSAsync(phoneNumbers, message);

    if (result === 'sent' || result === 'unknown') {
      return { sent: true };
    } else {
      return { sent: false, error: `SMS result: ${result}` };
    }
  } catch (err: any) {
    console.error('[SMS] Failed to send:', err);
    return {
      sent: false,
      error: err?.message ?? 'Unknown SMS error.',
    };
  }
}

/**
 * Check if the device supports SMS sending
 */
export async function isSmsAvailable(): Promise<boolean> {
  try {
    return await SMS.isAvailableAsync();
  } catch {
    return false;
  }
}
