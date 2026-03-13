/**
 * Email utilities
 * Provides email validation and template helpers
 */

import { isValidEmail as isValidEmailFormat } from './validation.js'

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  return isValidEmailFormat(email)
}

/**
 * Sanitize email (lowercase, trim)
 */
export function sanitizeEmail(email: string): string {
  return email.toLowerCase().trim()
}

/**
 * Format email subject
 */
export function formatEmailSubject(template: string, data: Record<string, string>): string {
  let subject = template
  for (const [key, value] of Object.entries(data)) {
    subject = subject.replace(new RegExp(`{{${key}}}`, 'g'), value)
  }
  return subject
}

/**
 * Format email template
 */
export function formatEmailTemplate(template: string, data: Record<string, any>): string {
  let content = template
  for (const [key, value] of Object.entries(data)) {
    const regex = new RegExp(`{{${key}}}`, 'g')
    content = content.replace(regex, String(value))
  }
  return content
}

/**
 * Extract email domain
 */
export function getEmailDomain(email: string): string | null {
  if (!isValidEmail(email)) return null
  return email.split('@')[1] || null
}

/**
 * Check if email is from allowed domain
 */
export function isEmailFromDomain(email: string, allowedDomains: string[]): boolean {
  const domain = getEmailDomain(email)
  if (!domain) return false
  return allowedDomains.includes(domain.toLowerCase())
}
