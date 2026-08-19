import { describe, expect, it } from 'vitest'
import { isCompleteFirebaseConfig } from './firebase'

describe('Firebase configuration', () => {
  it('accepts a complete web configuration', () => {
    expect(isCompleteFirebaseConfig({
      apiKey: 'public-web-key',
      authDomain: 'stride-example.firebaseapp.com',
      projectId: 'stride-example',
      appId: '1:123:web:abc',
    })).toBe(true)
  })

  it('rejects incomplete or placeholder configuration', () => {
    expect(isCompleteFirebaseConfig({ projectId: 'stride-example' })).toBe(false)
    expect(isCompleteFirebaseConfig({
      apiKey: 'public-web-key',
      authDomain: 'your-project.firebaseapp.com',
      projectId: 'your-project-id',
      appId: 'your-web-app-id',
    })).toBe(false)
  })
})
