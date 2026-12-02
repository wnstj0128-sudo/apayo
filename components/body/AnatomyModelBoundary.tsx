"use client";
import { Component, type ReactNode } from "react";
/** Isolate model failure inside the existing Canvas, retaining camera and skin. */
export class AnatomyModelBoundary extends Component<
  {
    children: ReactNode;
    fallback: ReactNode;
    resetKey: string;
    onFailure: (error: Error) => void;
  },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error("[APAYO Anatomy asset]", error);
    this.props.onFailure(error);
  }
  componentDidUpdate(prev: Readonly<{ resetKey: string }>) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey)
      this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
