# Command Palette Feature

## Overview

The Command Palette is a powerful feature that allows users to quickly add elements to their dashboard board by pressing the `/` key. This provides a fast, keyboard-driven way to insert charts, tables, and other components without navigating through menus.

## How to Use

### Opening the Command Palette

1. **Keyboard Shortcut**: Press `/` anywhere on the board (except when typing in input fields)
2. **Visual Indicator**: Look for the "Press / to quick add" hint below the "Add Element" button

### Using the Command Palette

1. **Search**: Type to search for elements by name, description, or category
2. **Navigate**: Use arrow keys (↑/↓) to move through results
3. **Select**: Press Enter to add the selected element to the board
4. **Close**: Press Escape or click outside the palette

### Available Categories

- **Content**: Text, Executive Summary, Banner, Media, Columns Layout
- **Financial Data**: Metric Cards, Metrics Group, Yearly Performance, Income Statement, Balance Sheet, Cash Flow
- **Analysis & Charts**: Revenue Chart, COGS Chart, Expenses Chart, Profitability Graph, Future Outlook
- **GL Accounts**: GL Account Chart, GL Account Comparison
- **KPI Analytics**: KPI Profitability Chart, KPI Revenue Chart, KPI Expense Chart

## Features

### Smart Search

- Real-time filtering as you type
- Searches across element names, descriptions, and categories
- Fuzzy matching for better discovery

### Keyboard Navigation

- Arrow keys for navigation
- Enter to select
- Escape to close
- Prevents `/` from opening multiple palettes

### Visual Feedback

- Hover effects on options
- Clear selection indicators
- Category color coding
- Size information display

### Responsive Design

- Works on all screen sizes
- Mobile-friendly interface
- Smooth animations and transitions

## Technical Implementation

### Components

- `CommandPalette.tsx`: Main command palette component
- Integrated into `board.tsx` with keyboard event handling

### State Management

- Tracks open/closed state
- Manages search query and filtered results
- Handles keyboard navigation state

### Event Handling

- Global keyboard listener for `/` key
- Prevents conflicts with input fields
- Handles outside clicks and focus management

### Styling

- Tailwind CSS for consistent design
- Custom animations for smooth UX
- Responsive breakpoints for all devices

## User Experience

The command palette follows modern UX patterns similar to:

- **Google Docs**: `/` command system
- **VS Code**: Command palette interface
- **Spotlight**: Quick search and selection

### Benefits

- **Speed**: Add elements in seconds without mouse navigation
- **Efficiency**: Keyboard-driven workflow for power users
- **Discovery**: Easy to find and explore available elements
- **Accessibility**: Screen reader friendly with proper ARIA labels

## Future Enhancements

Potential improvements could include:

- Recent elements list
- Favorite/pinned elements
- Custom element templates
- Bulk element insertion
- Element preview on hover
- Keyboard shortcuts for specific elements

## Troubleshooting

### Common Issues

1. **Command palette not opening**: Ensure you're not typing in an input field
2. **Keyboard navigation not working**: Check if another component has focus
3. **Elements not appearing**: Verify the element type is supported

### Browser Compatibility

- Modern browsers with ES6+ support
- Responsive design for mobile devices
- Touch-friendly interface for tablets

