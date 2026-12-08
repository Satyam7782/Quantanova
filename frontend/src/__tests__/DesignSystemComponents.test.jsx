import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  Badge,
  Breadcrumbs,
  Button,
  Dropdown,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  Modal,
  Pagination,
  Table,
} from '../components/ui';
import { ToastViewport } from '../components/ui/ToastViewport';
import { ToastProvider } from '../contexts/ToastContext';
import { useToast } from '../hooks/useToast';

function ToastTester() {
  const { addToast } = useToast();
  return (
    <Button onClick={() => addToast({ title: 'Saved', message: 'Settings updated', tone: 'success' })}>
      Notify
    </Button>
  );
}

describe('Phase 2 Design System UI Components', () => {
  it('renders Button loading state and prevents clicks while disabled', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Submit
      </Button>,
    );
    const btn = screen.getByRole('button', { name: /Submit/i });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('connects FormField error message via aria-describedby and role alert', () => {
    render(
      <FormField label="Student ID" required error="Student ID is required">
        <Input placeholder="MRU2026" />
      </FormField>,
    );
    const input = screen.getByLabelText(/Student ID/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Student ID is required');
  });

  it('opens and closes Modal with Escape key', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen title="Confirm Action" onClose={onClose}>
        <p>Modal body</p>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('selects an item in Dropdown and closes menu', () => {
    const onSelect = vi.fn();
    render(
      <Dropdown
        label="Track"
        items={[
          { value: 'qc', label: 'Quantum Computing' },
          { value: 'ai', label: 'Artificial Intelligence' },
        ]}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Track/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Quantum Computing' }));
    expect(onSelect).toHaveBeenCalledWith('qc', { value: 'qc', label: 'Quantum Computing' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('handles Pagination clicks and current page marker', () => {
    const onPageChange = vi.fn();
    render(<Pagination currentPage={2} totalPages={4} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('renders Table rows and falls back to EmptyState when empty', () => {
    const { rerender } = render(
      <Table
        caption="Members"
        columns={[{ key: 'name', header: 'Name' }]}
        data={[{ id: 1, name: 'Aarav Sharma' }]}
      />,
    );
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();

    rerender(
      <Table
        caption="Members"
        columns={[{ key: 'name', header: 'Name' }]}
        data={[]}
        emptyTitle="No members yet"
      />,
    );
    expect(screen.getByText('No members yet')).toBeInTheDocument();
  });

  it('displays Toast notifications and allows dismissal', () => {
    render(
      <ToastProvider>
        <ToastTester />
        <ToastViewport />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(screen.getByText('Saved')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });

  it('renders Breadcrumbs, Badge, EmptyState, and ErrorState retry action', () => {
    const onRetry = vi.fn();
    render(
      <MemoryRouter>
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Events' }]} />
        <Badge>Active</Badge>
        <EmptyState title="Empty Box" description="Nothing here" />
        <ErrorState title="Failed" message="Network issue" correlationId="ERR-1" onRetry={onRetry} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Events')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Ref: ERR-1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
