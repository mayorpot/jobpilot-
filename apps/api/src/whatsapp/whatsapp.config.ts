export function getWhatsAppConfig() {
  const {
    WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_PHONE_NUMBER_ID,
    WHATSAPP_VERIFY_TOKEN,
    META_APP_SECRET
  } = process.env;

  if (
    !WHATSAPP_ACCESS_TOKEN ||
    !WHATSAPP_PHONE_NUMBER_ID ||
    !WHATSAPP_VERIFY_TOKEN ||
    !META_APP_SECRET
  ) {
    throw new Error("WhatsApp environment variables are not fully configured");
  }

  return {
    accessToken: WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: WHATSAPP_PHONE_NUMBER_ID,
    verifyToken: WHATSAPP_VERIFY_TOKEN,
    appSecret: META_APP_SECRET,
    graphApiVersion: process.env.META_GRAPH_API_VERSION || "v27.0"
  };
}