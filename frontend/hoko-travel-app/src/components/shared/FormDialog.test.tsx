import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FormDialog } from './FormDialog'

describe('FormDialog', () => {
  it('renders title, description and children when open', () => {
    render(
      <FormDialog open onOpenChange={vi.fn()} title="New thing" description="Details here">
        <div>Body content</div>
      </FormDialog>,
    )
    expect(screen.getByRole('dialog', { name: /new thing/i })).toBeVisible()
    expect(screen.getByText('Details here')).toBeVisible()
    expect(screen.getByText('Body content')).toBeVisible()
  })
})
