// In-memory test email storage
export interface TestEmail {
  id: string
  to: string
  from: string
  subject: string
  html: string
  timestamp: number
  status: 'sent' | 'failed'
  errorMessage?: string
}

// In-memory storage
let testEmails: TestEmail[] = []

export function addTestEmail(email: Omit<TestEmail, 'id' | 'timestamp'>): TestEmail {
  const testEmail: TestEmail = {
    ...email,
    id: `EMAIL-${Date.now()}`,
    timestamp: Date.now(),
  }
  testEmails.push(testEmail)
  return testEmail
}

export function getAllTestEmails(): TestEmail[] {
  return [...testEmails]
}

export function getTestEmailById(id: string): TestEmail | undefined {
  return testEmails.find((e) => e.id === id)
}

export function clearTestEmails(): void {
  testEmails = []
}

export function getLatestTestEmail(): TestEmail | undefined {
  return testEmails[testEmails.length - 1]
}
