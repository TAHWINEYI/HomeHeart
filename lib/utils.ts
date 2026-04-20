import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { differenceInYears, parseISO } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getAge(dateOfBirth: string): number {
  return differenceInYears(new Date(), parseISO(dateOfBirth))
}

export function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0]}${lastName[0]}`.toUpperCase()
}

export function formatRelativeTime(date: string, referenceNow?: string | Date): string {
  const d = new Date(date)
  const now = referenceNow ? new Date(referenceNow) : new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return d.toLocaleDateString()
}

export const AFRICAN_COUNTRIES = [
  'Algeria', 'Angola', 'Benin', 'Botswana', 'Burkina Faso',
  'Burundi', 'Cameroon', 'Cape Verde', 'Central African Republic',
  'Chad', 'Comoros', 'Congo', 'Côte d\'Ivoire', 'DR Congo',
  'Djibouti', 'Egypt', 'Equatorial Guinea', 'Eritrea', 'Ethiopia',
  'Gabon', 'Gambia', 'Ghana', 'Guinea', 'Guinea-Bissau', 'Kenya',
  'Lesotho', 'Liberia', 'Libya', 'Madagascar', 'Malawi', 'Mali',
  'Mauritania', 'Mauritius', 'Morocco', 'Mozambique', 'Namibia',
  'Niger', 'Nigeria', 'Rwanda', 'São Tomé and Príncipe', 'Senegal',
  'Sierra Leone', 'Somalia', 'South Africa', 'South Sudan', 'Sudan',
  'Swaziland', 'Tanzania', 'Togo', 'Tunisia', 'Uganda', 'Zambia', 'Zimbabwe',
]

export const DIASPORA_COUNTRIES = [
  'Australia', 'Austria', 'Belgium', 'Canada', 'Denmark',
  'Finland', 'France', 'Germany', 'Ireland', 'Italy',
  'Netherlands', 'New Zealand', 'Norway', 'Portugal', 'Spain',
  'Sweden', 'Switzerland', 'United Kingdom', 'United States',
  'Other',
]

export const LANGUAGES = [
  'Amharic', 'Arabic', 'Dutch', 'English', 'French', 'German',
  'Hausa', 'Igbo', 'Italian', 'Lingala', 'Portuguese', 'Somali',
  'Spanish', 'Swahili', 'Swedish', 'Twi', 'Wolof', 'Yoruba', 'Zulu',
]
