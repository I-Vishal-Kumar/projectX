/**
 * Email Service
 * Handles email sending using nodemailer
 */

import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'

export interface EmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

export class EmailService {
  private transporter: Transporter | null = null

  /**
   * Initialize email transporter
   */
  initialize(): void {
    const smtpConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASSWORD || '',
      },
    }

    // Only create transporter if credentials are provided
    if (smtpConfig.auth.user && smtpConfig.auth.pass) {
      this.transporter = nodemailer.createTransport(smtpConfig)
      console.log('Email service initialized')
    } else {
      console.warn('Email service not configured - SMTP credentials missing')
    }
  }

  /**
   * Send email
   */
  async sendEmail(options: EmailOptions): Promise<void> {
    if (!this.transporter) {
      console.warn('Email service not initialized - email not sent:', options.subject)
      return
    }

    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.htmlToText(options.html),
      })
    } catch (error) {
      console.error('Error sending email:', error)
      throw error
    }
  }

  /**
   * Send verification email
   */
  async sendVerificationEmail(email: string, name: string, token: string): Promise<void> {
    const verificationUrl = `${process.env.APP_URL || 'http://localhost:3000'}/verify-email?token=${token}`
    
    const html = this.renderTemplate('verification', {
      name,
      verificationUrl,
      appName: process.env.APP_NAME || 'Project X',
    })

    await this.sendEmail({
      to: email,
      subject: 'Verify your email address',
      html,
    })
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(email: string, name: string, token: string): Promise<void> {
    const resetUrl = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=${token}`
    
    const html = this.renderTemplate('password-reset', {
      name,
      resetUrl,
      appName: process.env.APP_NAME || 'Project X',
    })

    await this.sendEmail({
      to: email,
      subject: 'Reset your password',
      html,
    })
  }

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    const html = this.renderTemplate('welcome', {
      name,
      appName: process.env.APP_NAME || 'Project X',
      appUrl: process.env.APP_URL || 'http://localhost:3000',
    })

    await this.sendEmail({
      to: email,
      subject: `Welcome to ${process.env.APP_NAME || 'Project X'}!`,
      html,
    })
  }

  /**
   * Send notification email
   */
  async sendNotificationEmail(
    email: string,
    name: string,
    notification: {
      title: string
      message: string
      link?: string
    }
  ): Promise<void> {
    const html = this.renderTemplate('notification', {
      name,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      appName: process.env.APP_NAME || 'Project X',
    })

    await this.sendEmail({
      to: email,
      subject: notification.title,
      html,
    })
  }

  /**
   * Send achievement unlock email
   */
  async sendAchievementEmail(
    email: string,
    name: string,
    achievement: {
      name: string
      description: string
      points: number
    }
  ): Promise<void> {
    const html = this.renderTemplate('achievement', {
      name,
      achievementName: achievement.name,
      achievementDescription: achievement.description,
      points: achievement.points,
      appName: process.env.APP_NAME || 'Project X',
      appUrl: process.env.APP_URL || 'http://localhost:3000',
    })

    await this.sendEmail({
      to: email,
      subject: `Achievement Unlocked: ${achievement.name}`,
      html,
    })
  }

  /**
   * Send weekly digest email
   */
  async sendWeeklyDigest(
    email: string,
    name: string,
    digest: {
      pointsEarned: number
      reviewsCompleted: number
      submissionsCreated: number
      achievementsUnlocked: number
      rank?: number
    }
  ): Promise<void> {
    const html = this.renderTemplate('weekly-digest', {
      name,
      pointsEarned: digest.pointsEarned,
      reviewsCompleted: digest.reviewsCompleted,
      submissionsCreated: digest.submissionsCreated,
      achievementsUnlocked: digest.achievementsUnlocked,
      rank: digest.rank,
      appName: process.env.APP_NAME || 'Project X',
      appUrl: process.env.APP_URL || 'http://localhost:3000',
    })

    await this.sendEmail({
      to: email,
      subject: `Your Weekly Summary - ${process.env.APP_NAME || 'Project X'}`,
      html,
    })
  }

  /**
   * Render email template
   */
  private renderTemplate(templateName: string, data: Record<string, any>): string {
    const templates: Record<string, string> = {
      verification: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Verify Your Email</h1>
            <p>Hi ${data.name},</p>
            <p>Welcome to ${data.appName}! Please verify your email address by clicking the button below:</p>
            <p><a href="${data.verificationUrl}" class="button">Verify Email</a></p>
            <p>Or copy and paste this link into your browser:</p>
            <p>${data.verificationUrl}</p>
            <p>This link will expire in 24 hours.</p>
          </div>
        </body>
        </html>
      `,
      'password-reset': `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Reset Your Password</h1>
            <p>Hi ${data.name},</p>
            <p>You requested to reset your password. Click the button below to reset it:</p>
            <p><a href="${data.resetUrl}" class="button">Reset Password</a></p>
            <p>Or copy and paste this link into your browser:</p>
            <p>${data.resetUrl}</p>
            <p>This link will expire in 1 hour.</p>
            <p>If you didn't request this, please ignore this email.</p>
          </div>
        </body>
        </html>
      `,
      welcome: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Welcome to ${data.appName}!</h1>
            <p>Hi ${data.name},</p>
            <p>Thank you for joining ${data.appName}! We're excited to have you on board.</p>
            <p>Get started by:</p>
            <ul>
              <li>Creating your first code submission</li>
              <li>Reviewing code from other developers</li>
              <li>Earning points and climbing the leaderboard</li>
            </ul>
            <p><a href="${data.appUrl}">Visit ${data.appName}</a></p>
          </div>
        </body>
        </html>
      `,
      notification: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>${data.title}</h1>
            <p>Hi ${data.name},</p>
            <p>${data.message}</p>
            ${data.link ? `<p><a href="${data.link}" class="button">View Details</a></p>` : ''}
          </div>
        </body>
        </html>
      `,
      achievement: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .button { display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🎉 Achievement Unlocked!</h1>
            <p>Hi ${data.name},</p>
            <p>Congratulations! You've unlocked the achievement:</p>
            <h2>${data.achievementName}</h2>
            <p>${data.achievementDescription}</p>
            <p>You earned <strong>${data.points} points</strong>!</p>
            <p><a href="${data.appUrl}/achievements" class="button">View Achievements</a></p>
          </div>
        </body>
        </html>
      `,
      'weekly-digest': `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .stats { background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .stat-item { margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Your Weekly Summary</h1>
            <p>Hi ${data.name},</p>
            <p>Here's what you accomplished this week:</p>
            <div class="stats">
              <div class="stat-item"><strong>Points Earned:</strong> ${data.pointsEarned}</div>
              <div class="stat-item"><strong>Reviews Completed:</strong> ${data.reviewsCompleted}</div>
              <div class="stat-item"><strong>Submissions Created:</strong> ${data.submissionsCreated}</div>
              <div class="stat-item"><strong>Achievements Unlocked:</strong> ${data.achievementsUnlocked}</div>
              ${data.rank ? `<div class="stat-item"><strong>Current Rank:</strong> #${data.rank}</div>` : ''}
            </div>
            <p><a href="${data.appUrl}">Continue your journey on ${data.appName}</a></p>
          </div>
        </body>
        </html>
      `,
    }

    return templates[templateName] || '<p>Email template not found</p>'
  }

  /**
   * Convert HTML to plain text (simple version)
   */
  private htmlToText(html: string): string {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim()
  }
}

export const emailService = new EmailService()
