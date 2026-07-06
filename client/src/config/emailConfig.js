export const emailConfig = {
  FROM_EMAIL: 'ops@businessonbot.com',
  TO_EMAIL: 'rml.tokens@routemobile.com',
  CC_EMAIL: 'ops-cc@businessonbot.com',
  BCC_EMAIL: 'ops-bcc@businessonbot.com',
  CHECKING_EMAIL: 'paavendan@businessonbot.com',
  DEFAULT_SIGNATURE: "Best regards,\nOperations Team\nBusinessOnBot",
  DEFAULT_SUBJECT_TEMPLATE: '[TOKEN-RENEWAL] Request for {{brandName}} (RML Username: {{rmlUsername}})',
  RML_TEAM_NAME: 'Route Mobile Support',
  REQUEST_PREFIX: 'RML-REQ-',
  COMPANY_NAME: 'BusinessOnBot',
  DEFAULT_REPLY_TO: 'ops-reply@businessonbot.com',
  SUBJECT_TEMPLATE: '[TOKEN-RENEWAL] Request for {{brandName}} (RML Username: {{rmlUsername}})',
  REQUEST_TEMPLATE: "Dear Route Mobile Team,\n\nPlease renew the token for the brand {{brandName}} (RML Username: {{rmlUsername}}).\n\nCurrent Expiry: {{currentExpiry}}\nRequested By: {{requestedBy}}\nCompany: {{company}}\nSupport Email: {{supportEmail}}\n\n{{defaultSignature}}"
};
