import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from './fields'

describe('Field', () => {
  it('links error text to the control via aria-describedby and aria-invalid', () => {
    render(
      <Field label="Email" htmlFor="email" error="Email is required">
        <input id="email" />
      </Field>,
    )

    const input = screen.getByLabelText('Email')
    const error = screen.getByRole('alert')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', error.id)
    expect(error).toHaveAttribute('id', 'email-error')
    expect(error).toHaveTextContent('Email is required')
  })

  it('does not add error wiring when there is no error', () => {
    render(
      <Field label="Email" htmlFor="email">
        <input id="email" />
      </Field>,
    )

    const input = screen.getByLabelText('Email')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
