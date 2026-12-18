import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SafeImage from '../src/components/shared/SafeImage.jsx';

describe('SafeImage', () => {
  it('renders a neutral fallback for an empty source', () => {
    render(<SafeImage alt="A fabric bag" className="aspect-square" src="" />);

    const fallback = screen.getByRole('img', { name: 'A fabric bag' });
    expect(fallback.tagName).toBe('DIV');
    expect(fallback).toHaveClass('aspect-square');
  });

  it('replaces an image that fails to load with the same accessible fallback', () => {
    render(<SafeImage alt="A maker portrait" className="rounded-full" src="/broken.jpg" />);

    const image = screen.getByRole('img', { name: 'A maker portrait' });
    expect(image.tagName).toBe('IMG');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');

    fireEvent.error(image);

    const fallback = screen.getByRole('img', { name: 'A maker portrait' });
    expect(fallback.tagName).toBe('DIV');
    expect(fallback).toHaveClass('rounded-full');
  });
});
