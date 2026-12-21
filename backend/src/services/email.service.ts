
export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailProvider {
  sendEmail(message: EmailMessage): Promise<void>;
}

class ConsoleEmailProvider implements EmailProvider {
  async sendEmail(message: EmailMessage): Promise<void> {
    console.info(
      "[EMAIL DELIVERY UNCONFIGURED] Configure EMAIL_API_URL and EMAIL_API_KEY to deliver account emails."
    );
  }
}

class HttpEmailProvider implements EmailProvider {
  private readonly endpoint: string;
  private readonly apiKey: string;

  constructor(endpoint: string, apiKey: string) {
    this.endpoint = endpoint;
    this.apiKey = apiKey;
  }

  async sendEmail(message: EmailMessage): Promise<void> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetch(this.endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      });

      if (!response.ok) {
        throw new Error("Email provider rejected the message.");
      }
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function getEmailProvider(): EmailProvider {
  const endpoint = process.env.EMAIL_API_URL;
  const apiKey = process.env.EMAIL_API_KEY;

  if (endpoint && apiKey) {
    return new HttpEmailProvider(endpoint, apiKey);
  }

  return new ConsoleEmailProvider();
}

export async function sendAuthEmail(
  message: EmailMessage
): Promise<void> {
  await getEmailProvider().sendEmail(message);
}
