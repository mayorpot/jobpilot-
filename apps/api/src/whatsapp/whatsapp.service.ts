import { getWhatsAppConfig } from "./whatsapp.config.js";

interface WhatsAppSendResult {
  messaging_product: string;
  contacts?: Array<{
    input: string;
    wa_id: string;
  }>;
  messages?: Array<{
    id: string;
  }>;
}

export async function sendWhatsAppText(
  recipient: string,
  message: string
): Promise<WhatsAppSendResult> {
  const config = getWhatsAppConfig();

  const normalizedRecipient = recipient.replace(/\D/g, "");

  if (!normalizedRecipient || normalizedRecipient.length < 8) {
    throw new Error("INVALID_WHATSAPP_RECIPIENT");
  }

  if (!message.trim() || message.length > 4096) {
    throw new Error("INVALID_WHATSAPP_MESSAGE");
  }

  const response = await fetch(
    `https://graph.facebook.com/${config.graphApiVersion}/${config.phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizedRecipient,
        type: "text",
        text: {
          preview_url: false,
          body: message
        }
      }),
      signal: AbortSignal.timeout(15000)
    }
  );

  const result = await response.json();

  if (!response.ok) {
    console.error("WhatsApp API error:", result);
    throw new Error("WHATSAPP_MESSAGE_DELIVERY_FAILED");
  }

  return result as WhatsAppSendResult;
}