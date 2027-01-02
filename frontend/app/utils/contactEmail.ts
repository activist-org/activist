// SPDX-License-Identifier: AGPL-3.0-or-later
interface ContactEmail {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export function createContactMailto({
  name,
  email,
  subject,
  message,
}: ContactEmail): string {
  const body = [`Name: ${name}`, `Email: ${email}`, "", message].join("\n");
  const params = new URLSearchParams({
    subject: `activist contact form: ${subject}`,
    body,
  });

  return `mailto:team@activist.org?${params.toString()}`;
}
