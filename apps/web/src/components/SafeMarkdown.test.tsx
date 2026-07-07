import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SafeMarkdown } from './SafeMarkdown'

describe('SafeMarkdown', () => {
  it('blocks script tag injection', () => {
    const { container } = render(
      <SafeMarkdown content={'# Title\n\n<script>alert("xss")</script>'} />,
    )
    expect(container.querySelector('script')).toBeNull()
    expect(container.innerHTML).not.toContain('alert')
  })

  it('blocks img onerror injection', () => {
    const { container } = render(
      <SafeMarkdown content={'<img src="x" onerror="alert(1)" />'} />,
    )
    const img = container.querySelector('img')
    expect(img).toBeNull()
    expect(container.innerHTML).not.toMatch(/onerror\s*=/)
  })

  it('renders safe markdown headings', () => {
    render(<SafeMarkdown content="## Market outlook" />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Market outlook')
  })

  it('shows empty message for blank content', () => {
    render(<SafeMarkdown content="   " />)
    expect(screen.getByText('暂无内容')).toBeInTheDocument()
  })
})
