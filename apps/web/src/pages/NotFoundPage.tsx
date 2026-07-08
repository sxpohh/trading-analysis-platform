import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>页面不存在</CardTitle>
        <CardDescription>你访问的链接可能已失效，或地址输入有误。</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button render={<Link to="/" />}>返回工作台</Button>
        <Button variant="outline" render={<Link to="/analyze" />}>
          发起分析
        </Button>
      </CardContent>
    </Card>
  )
}
