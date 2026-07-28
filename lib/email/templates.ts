const EMAIL_STYLES = `
@media screen {
  @font-face {
    font-family: 'Source Sans Pro';
    font-style: normal;
    font-weight: 400;
    src: local('Source Sans Pro Regular'), local('SourceSansPro-Regular'), url(https://fonts.gstatic.com/s/sourcesanspro/v10/ODelI1aHBYDBqgeIAH2zlBM0YzuT7MdOe03otPbuUS0.woff) format('woff');
  }
  @font-face {
    font-family: 'Source Sans Pro';
    font-style: normal;
    font-weight: 700;
    src: local('Source Sans Pro Bold'), local('SourceSansPro-Bold'), url(https://fonts.gstatic.com/s/sourcesanspro/v10/toadOcfmlt9b38dHJxOBGFkQc6VGVFSmCnC_l7QZG60.woff) format('woff');
  }
}
body, table, td, a { -ms-text-size-adjust: 100%; -webkit-text-size-adjust: 100%; }
table, td { mso-table-rspace: 0pt; mso-table-lspace: 0pt; }
img { -ms-interpolation-mode: bicubic; }
a[x-apple-data-detectors] { font-family: inherit !important; font-size: inherit !important; font-weight: inherit !important; line-height: inherit !important; color: inherit !important; text-decoration: none !important; }
div[style*="margin: 16px 0;"] { margin: 0 !important; }
body { width: 100% !important; height: 100% !important; padding: 0 !important; margin: 0 !important; }
table { border-collapse: collapse !important; }
a { color: #1a82e2; }
img { height: auto; line-height: 100%; text-decoration: none; border: 0; outline: none; }
`;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function row(label: string, value: string): string {
  return `<tr><td style="padding:8px 12px;border:1px solid #ddd;font-weight:500;">${escapeHtml(label)}</td><td style="padding:8px 12px;border:1px solid #ddd;">${escapeHtml(value)}</td></tr>`;
}

function wrap(title: string, body: string, teamName: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="x-ua-compatible" content="ie=edge">
<title>${escapeHtml(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style type="text/css">${EMAIL_STYLES}</style>
</head>
<body style="background-color:#e9ecef;">
<table border="0" cellpadding="0" cellspacing="0" width="100%">
<tr><td align="center" bgcolor="#e9ecef">
<!--[if (gte mso 9)|(IE)]><table align="center" border="0" cellpadding="0" cellspacing="0" width="600"><tr><td align="center" valign="top" width="600"><![endif]-->
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;">
<tr><td align="left" bgcolor="#ffffff" style="padding:24px;font-family:'Source Sans Pro',Helvetica,Arial,sans-serif;font-size:16px;line-height:24px;">
${body}
</td></tr>
<tr><td align="left" bgcolor="#ffffff" style="padding:24px;font-family:'Source Sans Pro',Helvetica,Arial,sans-serif;font-size:16px;line-height:24px;border-bottom:3px solid #d4dadf">
<p style="margin:0;">Cheers,<br>${escapeHtml(teamName)} Team</p>
</td></tr>
</table>
<!--[if (gte mso 9)|(IE)]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`;
}

// ── Contact / Enquiry ──
export function contactTemplate(data: {
  name: string; email: string; phone: string; country: string; message: string;
}, teamName: string): { subject: string; html: string } {
  const subject = `New Contact Enquiry from ${data.name}`;
  const html = wrap(subject, `
<p>Dear Admin,<br>You received an enquiry form from ${escapeHtml(data.name)}</p>
<h4>User Details</h4>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${row("Name", data.name)}
${row("Email", data.email)}
${row("Phone No", data.phone)}
${row("Country", data.country)}
${row("Message", data.message)}
</table>
`, teamName);
  return { subject, html };
}

// ── Brochure Download ──
export function brochureTemplate(data: {
  name: string; email: string; phone: string; country: string; message: string;
}, teamName: string): { subject: string; html: string } {
  const subject = `Brochure Downloaded by ${data.name}`;
  const html = wrap(subject, `
<p>Dear Admin,<br>Brochure has been downloaded by ${escapeHtml(data.name)}</p>
<h4>User Details</h4>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${row("Name", data.name)}
${row("Email", data.email)}
${row("Phone No", data.phone)}
${row("Country", data.country)}
${row("Message", data.message)}
</table>
`, teamName);
  return { subject, html };
}

// ── Sponsor Prospectus Download ──
export function sponsorTemplate(data: {
  name: string; email: string; phone: string; country: string; message: string;
}, teamName: string): { subject: string; html: string } {
  const subject = `Sponsorship Prospectus Downloaded by ${data.name}`;
  const html = wrap(subject, `
<p>Dear Admin,<br>Sponsorship Prospectus has been downloaded by ${escapeHtml(data.name)}</p>
<h4>User Details</h4>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${row("Name", data.name)}
${row("Email", data.email)}
${row("Phone No", data.phone)}
${row("Country", data.country)}
${row("Message", data.message)}
</table>
`, teamName);
  return { subject, html };
}

// ── Subscriber ──
export function subscriberTemplate(data: {
  email: string;
}, teamName: string): { subject: string; html: string } {
  const subject = "New Subscriber";
  const html = wrap(subject, `
<p>Dear Admin,<br>You received a subscriber</p>
<p><strong>Subscriber Email</strong>&nbsp;:&nbsp;${escapeHtml(data.email)}</p>
`, teamName);
  return { subject, html };
}

// ── Sign Up for Updates ──
export function signupTemplate(data: {
  email: string; first_name: string; last_name: string;
}, teamName: string): { subject: string; html: string } {
  const subject = `Sign Up for Updates from ${data.first_name}`;
  const html = wrap(subject, `
<p>Dear Admin,<br>You received a Sign Up for Updates from ${escapeHtml(data.first_name)}</p>
<h4>User Details</h4>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${row("Email", data.email)}
${row("First Name", data.first_name)}
${row("Last Name", data.last_name)}
</table>
`, teamName);
  return { subject, html };
}

// ── Abstract Submission ──
export function abstractTemplate(data: {
  name: string; title?: string; email: string; alt_email?: string;
  organization?: string; phone: string; whatsapp?: string;
  city?: string; country: string; interested_in?: string;
  abstract_title?: string; message?: string; abstract_file?: string;
}, teamName: string): { subject: string; html: string } {
  const subject = `Abstract Received from ${data.name}`;
  // Built directly rather than via row(): row() escapes its value, which would
  // render the anchor as literal text instead of a clickable download link.
  const fileRow = data.abstract_file
    ? `<tr><td style="padding:8px 12px;border:1px solid #ddd;font-weight:500;">Abstract File</td><td style="padding:8px 12px;border:1px solid #ddd;"><a href="${escapeHtml(data.abstract_file)}" target="_blank" rel="noopener">Download Abstract</a></td></tr>`
    : "";
  const rows = [
    row("Name", [data.title, data.name].filter(Boolean).join(" ")),
    row("Email", data.email),
    data.alt_email ? row("Alternative Email", data.alt_email) : "",
    data.organization ? row("Organisation", data.organization) : "",
    row("Phone No", data.phone),
    data.whatsapp ? row("WhatsApp Number", data.whatsapp) : "",
    data.city ? row("City", data.city) : "",
    row("Country", data.country),
    data.interested_in ? row("Interested In", data.interested_in) : "",
    data.abstract_title ? row("Abstract Title", data.abstract_title) : "",
    data.message ? row("Message", data.message) : "",
    fileRow,
  ].filter(Boolean).join("\n");

  const html = wrap(subject, `
<p>Dear Admin,<br>You received an abstract from ${escapeHtml(data.name)}</p>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${rows}
</table>
`, teamName);
  return { subject, html };
}

// ── Payment Received ──
export function paymentReceivedTemplate(data: {
  gateway: string;
  transaction_id: string;
  amount?: number;
  currency?: string;
  name?: string;
  email?: string;
  registration_id?: string;
}, teamName: string): { subject: string; html: string } {
  const subject = `Payment Received${data.name ? ` from ${data.name}` : ""}`;
  const rows: string[] = [];
  rows.push(row("Payment Gateway", data.gateway));
  rows.push(row("Transaction ID", data.transaction_id));
  if (data.amount != null) rows.push(row("Amount", `${(data.currency || "USD").toUpperCase()} $${data.amount.toFixed(2)}`));
  if (data.name) rows.push(row("Name", data.name));
  if (data.email) rows.push(row("Email", data.email));
  if (data.registration_id) rows.push(row("Registration ID", data.registration_id));

  const html = wrap(subject, `
<p>Dear Admin,<br>A payment has been successfully received.</p>
<h4>Payment Details</h4>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${rows.join("\n")}
</table>
`, teamName);
  return { subject, html };
}

// ── Payment Failed ──
export function paymentFailedTemplate(data: {
  gateway: string;
  transaction_id?: string;
  name?: string;
  email?: string;
  registration_id?: string;
}, teamName: string): { subject: string; html: string } {
  const subject = `Payment Failed${data.name ? ` for ${data.name}` : ""}`;
  const rows: string[] = [];
  rows.push(row("Payment Gateway", data.gateway));
  if (data.transaction_id) rows.push(row("Transaction ID", data.transaction_id));
  if (data.name) rows.push(row("Name", data.name));
  if (data.email) rows.push(row("Email", data.email));
  if (data.registration_id) rows.push(row("Registration ID", data.registration_id));

  const html = wrap(subject, `
<p>Dear Admin,<br>A payment attempt has <strong>failed</strong>.</p>
<h4>Payment Details</h4>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${rows.join("\n")}
</table>
`, teamName);
  return { subject, html };
}

// ── Registration ──
export function registerTemplate(data: {
  name: string; title?: string; email: string; alt_email?: string;
  phone: string; whatsapp?: string; institution?: string; country: string;
  participation_type: string; registration_price: number; participants?: number;
  accommodation_label?: string; accommodation_price?: number;
  accompanying_count?: number; accompanying_price_each?: number;
  total_price: number;
  payment_type?: string;
}, teamName: string): { subject: string; html: string } {
  const rows: string[] = [];
  if (data.payment_type) rows.push(row("Payment Type", data.payment_type));
  rows.push(row("Name", [data.title, data.name].filter(Boolean).join(" ")));
  rows.push(row("Email", data.email));
  if (data.alt_email) rows.push(row("Alternative Email", data.alt_email));
  rows.push(row("Phone No", data.phone));
  if (data.whatsapp) rows.push(row("WhatsApp Number", data.whatsapp));
  if (data.institution) rows.push(row("Institution", data.institution));
  rows.push(row("Country", data.country));
  rows.push(row("Registration Type", data.participation_type));
  rows.push(row("Registration Price", `$${data.registration_price.toFixed(2)}`));
  if (data.participants && data.participants > 0) {
    rows.push(row("Participants", String(data.participants)));
  }
  if (data.accommodation_label && data.accommodation_price && data.accommodation_price > 0) {
    rows.push(row("Accommodation", `${data.accommodation_label} - $${data.accommodation_price.toFixed(2)}`));
  }
  if (data.accompanying_count && data.accompanying_count > 0) {
    const eachPrice = data.accompanying_price_each ? ` ($${data.accompanying_price_each.toFixed(2)} each)` : "";
    rows.push(row(`Accompanying Persons${eachPrice}`, String(data.accompanying_count)));
  }
  rows.push(`<tr style="background-color:#f5f5f5;"><td style="padding:8px 12px;border:1px solid #ddd;font-weight:700;">Total Price</td><td style="padding:8px 12px;border:1px solid #ddd;font-size:18px;font-weight:700;">$${data.total_price.toFixed(2)}</td></tr>`);

  const subject = `New Registration from ${data.name}`;
  const html = wrap(subject, `
<p>Dear Admin,<br>You received a registration from ${escapeHtml(data.name)}</p>
<h4>Registration Details</h4>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid #ddd;">
${rows.join("\n")}
</table>
`, teamName);
  return { subject, html };
}
