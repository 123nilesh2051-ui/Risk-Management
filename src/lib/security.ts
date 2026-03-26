export function sanitizeInput(input: string): string {
  const div = document.createElement("div");
  div.textContent = input;
  return div.innerHTML;
}

export function getPasswordStrength(password: string): { label: string; score: number; color: string } {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { label: "Weak", score: 33, color: "hsl(var(--destructive))" };
  if (score <= 3) return { label: "Medium", score: 66, color: "hsl(var(--warning))" };
  return { label: "Strong", score: 100, color: "hsl(var(--success))" };
}

export function calculateRiskScore(answers: string[]): number {
  return answers.reduce((sum, a) => {
    if (a === "yes") return sum;
    if (a === "not_sure") return sum + 8;
    return sum + 15;
  }, 0);
}

export function getRiskLevel(score: number): { level: string; color: string } {
  if (score <= 30) return { level: "Low", color: "hsl(var(--chart-low))" };
  if (score <= 70) return { level: "Medium", color: "hsl(var(--chart-medium))" };
  return { level: "High", color: "hsl(var(--chart-high))" };
}

export function getRecommendation(level: string): string {
  switch (level) {
    case "Low":
      return "Your cybersecurity posture is good. Continue maintaining current practices, keep software updated, and conduct regular security audits.";
    case "Medium":
      return "There are areas of concern. Implement multi-factor authentication, review access controls, update security policies, and schedule employee training.";
    case "High":
      return "Immediate action required! Conduct a thorough security audit, implement endpoint protection, enforce strong password policies, and consider engaging a cybersecurity consultant.";
    default:
      return "";
  }
}

export const SECURITY_QUESTIONS = [
  "Do you use multi-factor authentication (MFA) for all critical accounts?",
  "Are your software and operating systems regularly updated?",
  "Do you have a firewall configured and active?",
  "Is your data encrypted both at rest and in transit?",
  "Do you conduct regular security awareness training for employees?",
  "Do you have an incident response plan documented and tested?",
  "Are access controls reviewed and updated periodically?",
  "Do you perform regular vulnerability assessments and penetration testing?",
  "Is there a secure backup strategy with offsite/cloud backups?",
  "Do you monitor network traffic for suspicious activity?",
];
