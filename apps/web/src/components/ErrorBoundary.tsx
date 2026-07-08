import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught:', error, info.componentStack)
    }
  }

  render() {
    if (this.state.error) {
      return (
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle>页面加载出错</CardTitle>
            <CardDescription>
              当前页面遇到意外错误。你可以返回工作台后重试，或刷新页面。
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button onClick={() => window.location.reload()}>刷新页面</Button>
            <Button variant="outline" render={<Link to="/" />}>
              返回工作台
            </Button>
          </CardContent>
        </Card>
      )
    }
    return this.props.children
  }
}
