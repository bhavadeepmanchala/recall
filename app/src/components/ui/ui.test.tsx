import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button, Dialog, DifficultyBadge, Input, Select } from '.'

describe('Input', () => {
  it('links the label, hint and error to the control', () => {
    render(<Input label="Link" hint="A full address." error="Enter a full link." />)
    const input = screen.getByLabelText('Link')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Enter a full link.')
    expect(screen.queryByText('A full address.')).not.toBeInTheDocument()
  })

  it('shows the hint when there is no error', () => {
    render(<Input label="Title" hint="The name the platform uses." />)
    expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('The name the platform uses.')
  })
})

describe('Select', () => {
  it('renders labelled options', async () => {
    render(<Select label="Difficulty" options={[{ value: 'easy', label: 'Easy' }, { value: 'hard', label: 'Hard' }]} />)
    const select = screen.getByLabelText('Difficulty')
    await userEvent.selectOptions(select, 'hard')
    expect(select).toHaveValue('hard')
  })
})

describe('Button and Badge', () => {
  it('defaults buttons to type="button" so they never submit forms by accident', () => {
    render(<Button>Save changes</Button>)
    expect(screen.getByRole('button', { name: 'Save changes' })).toHaveAttribute('type', 'button')
  })

  it('labels difficulty in sentence case', () => {
    render(<DifficultyBadge difficulty="medium" />)
    expect(screen.getByText('Medium')).toBeInTheDocument()
  })
})

function DialogHarness({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Dialog
        open={open}
        onClose={() => {
          onClose?.()
          setOpen(false)
        }}
        title="Add problem"
        description="Log a problem you just solved."
      >
        <p>Body</p>
      </Dialog>
    </>
  )
}

describe('Dialog', () => {
  it('opens with an accessible name and closes from the close button', async () => {
    render(<DialogHarness />)
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog', { name: 'Add problem' })
    expect(dialog).toHaveAccessibleDescription('Log a problem you just solved.')
    expect(screen.getByText('Body')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('closes on a backdrop click but not when a drag starts inside', async () => {
    render(<DialogHarness />)
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.pointerDown(screen.getByText('Body'))
    fireEvent.click(dialog)
    expect(screen.getByText('Body')).toBeInTheDocument()
    fireEvent.pointerDown(dialog)
    fireEvent.click(dialog)
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('asks the parent to close on Escape (the cancel event)', async () => {
    const onClose = vi.fn()
    render(<DialogHarness onClose={onClose} />)
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
