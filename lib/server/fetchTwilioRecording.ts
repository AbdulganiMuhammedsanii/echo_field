import { getTwilioConfig } from "@/lib/twilioServer";

/** Downloads a Twilio call recording MP3 using server credentials. */
export async function fetchTwilioRecordingMp3(recordingSid: string): Promise<ArrayBuffer> {
  const config = getTwilioConfig();
  if (!config) {
    throw new Error("Twilio is not configured");
  }

  const recordingUrl = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Recordings/${recordingSid}.mp3`;
  const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString("base64");

  const upstream = await fetch(recordingUrl, {
    headers: { Authorization: `Basic ${auth}` },
  });

  if (!upstream.ok) {
    throw new Error(`Twilio recording fetch failed (${upstream.status})`);
  }

  return upstream.arrayBuffer();
}
