import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props { children: ReactNode; resetKey?: string; fullScreen?: boolean }
interface State { error: Error | null }

/** Keeps one broken page from blanking the whole app; resets on navigation. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className={this.props.fullScreen ? 'grid min-h-screen place-items-center p-6' : 'grid place-items-center py-20'}>
        <div className="max-w-md space-y-4 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-danger/12 text-danger">
            <AlertTriangle className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">This page hit an error</h2>
            <p className="text-sm text-muted-foreground">{this.state.error.message || 'Unexpected error'}</p>
          </div>
          <Button variant="outline" onClick={() => this.setState({ error: null })}>Try again</Button>
        </div>
      </div>
    );
  }
}
