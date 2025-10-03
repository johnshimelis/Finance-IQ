# Multi-Dashboard Feature Implementation

This document describes the implementation of the multiple dashboards feature in the Financial System application.

## Overview

The multi-dashboard feature allows users to create and manage multiple dashboards with different filtering criteria based on business entities (accounts, classes, departments, locations, subsidiaries). Each dashboard can be filtered by specific items from these categories, providing focused views of financial data.

## Architecture

### Core Components

1. **EnhancedCreateDashboardModal** - 3-step dashboard creation flow
2. **MultiSelectTableValueSelector** - Multi-selection interface for database items
3. **DashboardFilterContext** - Context for managing dashboard filters
4. **DashboardFilterDisplay** - UI component for showing current filters
5. **FilteredDataExample** - Example component showing filter usage

### Data Flow

```
User selects dashboard type → User selects multiple items → User selects elements → Dashboard created with filters
```

## Features

### 1. Dashboard Creation Flow

#### Step 1: Dashboard Type & Information

- Choose dashboard type: `accounts`, `classes`, `departments`, `locations`, or `subsidiaries`
- Enter dashboard name and description
- Type selection determines available items in next step

#### Step 2: Select Items

- Multi-select interface for choosing specific items from the selected type
- Real-time search and filtering
- Support for selecting multiple items with visual feedback
- Items are fetched from the same database tables used by the Tables tab

#### Step 3: Add Elements

- Choose dashboard elements/components to include
- Optional step - can create empty dashboard
- Elements will be filtered by selected items when dashboard is displayed

### 2. Data Filtering

#### Filter Context

The `DashboardFilterContext` provides:

- Current filter state management
- Filter query generation for database queries
- Filter description for UI display
- Hooks for applying filters to data

#### Filter Application

```typescript
// In a dashboard component
import { useApplyDashboardFilter } from "../contexts/DashboardFilterContext";

const filteredData = useApplyDashboardFilter(originalData, "account");
```

### 3. Database Integration

#### Available Items Source

Items are fetched from the same NetSuite API endpoints used by the Tables tab:

- **Accounts**: `account` table with parent-child relationships
- **Classes**: `classification` table
- **Departments**: `department` table
- **Locations**: `location` table
- **Subsidiaries**: `subsidiary` table

#### Filter Query Generation

Filters are converted to SQL WHERE clauses:

```sql
-- Example for account filtering
WHERE account IN ('123', '456', '789')

-- Example for class filtering
WHERE class IN ('class1', 'class2')
```

## Usage

### Creating a New Dashboard

1. Navigate to `/dashboard/board`
2. Click "Create Dashboard"
3. Follow the 3-step process:
   - Select type and enter details
   - Choose specific items to filter by
   - Add dashboard elements (optional)

### Using Filters in Components

```typescript
import {
  useDashboardFilter,
  useApplyDashboardFilter,
} from "../contexts/DashboardFilterContext";

function MyDashboardComponent() {
  const { currentFilter, isFilterActive } = useDashboardFilter();
  const filteredData = useApplyDashboardFilter(originalData, "account");

  return (
    <div>
      {isFilterActive && (
        <div>Filtered by: {currentFilter?.selectedValues.length} items</div>
      )}
      {/* Render filtered data */}
    </div>
  );
}
```

### Displaying Filter Status

```typescript
import DashboardFilterDisplay from "../components/DashboardFilterDisplay";

function DashboardHeader() {
  return (
    <div>
      <h1>My Dashboard</h1>
      <DashboardFilterDisplay />
    </div>
  );
}
```

## Configuration

### Dashboard Types

Supported dashboard types and their corresponding database tables:

| Type         | Table          | Display Field                | Secondary Field |
| ------------ | -------------- | ---------------------------- | --------------- |
| accounts     | account        | accountsearchdisplaynamecopy | acctnumber      |
| classes      | classification | name                         | fullname        |
| departments  | department     | name                         | fullname        |
| locations    | location       | name                         | fullname        |
| subsidiaries | subsidiary     | name                         | legalname       |

### Filter Field Mapping

When applying filters to data, use the appropriate field name:

| Dashboard Type | Filter Field |
| -------------- | ------------ |
| accounts       | 'account'    |
| classes        | 'class'      |
| departments    | 'department' |
| locations      | 'location'   |
| subsidiaries   | 'subsidiary' |

## Backward Compatibility

The implementation maintains backward compatibility with existing dashboards:

- Single-value filters are automatically converted to multi-value format
- Existing dashboard configurations continue to work
- Old dashboard creation flow remains available

## Database Schema

### Saved Boards Table Updates

The `board_config` field now supports both formats:

```json
// New multi-value format
{
  "selectedValues": [
    {"id": "123", "name": "Account Name"},
    {"id": "456", "name": "Another Account"}
  ],
  "type": "accounts"
}

// Legacy single-value format (still supported)
{
  "selectedValue": "123",
  "selectedValueName": "Account Name",
  "type": "accounts"
}
```

## Testing

### Manual Testing Steps

1. **Create Dashboard Flow**:

   - Test each dashboard type
   - Verify multi-selection works
   - Check element selection
   - Confirm dashboard creation

2. **Filter Application**:

   - Create dashboard with specific filters
   - Verify data is filtered correctly
   - Test filter display component
   - Check filter clearing

3. **Backward Compatibility**:
   - Load existing dashboards
   - Verify they work with new system
   - Check single-value to multi-value conversion

### Component Testing

```typescript
// Example test for filter context
import { render, screen } from "@testing-library/react";
import { DashboardFilterProvider } from "../contexts/DashboardFilterContext";

test("displays filter status correctly", () => {
  const mockFilter = {
    type: "accounts",
    selectedValues: [{ id: "123", name: "Test Account" }],
  };

  render(
    <DashboardFilterProvider initialFilter={mockFilter}>
      <DashboardFilterDisplay />
    </DashboardFilterProvider>
  );

  expect(
    screen.getByText("Filtered by Account: Test Account")
  ).toBeInTheDocument();
});
```

## Future Enhancements

1. **Advanced Filtering**: Support for date ranges, custom filters
2. **Filter Presets**: Save and reuse common filter combinations
3. **Cross-Dashboard Filtering**: Apply same filters across multiple dashboards
4. **Filter Analytics**: Track which filters are most commonly used
5. **Dynamic Filtering**: Real-time filter updates without page refresh

## Troubleshooting

### Common Issues

1. **Filter Not Applied**: Check that the filter field name matches the data structure
2. **No Items Available**: Verify NetSuite connection and data sync
3. **Performance Issues**: Consider pagination for large item lists
4. **UI Not Updating**: Ensure components are wrapped with DashboardFilterProvider

### Debug Mode

Enable debug information by setting `NODE_ENV=development` to see filter status and data counts in the UI.

## Migration Guide

### For Existing Dashboards

No migration is required. Existing dashboards will automatically work with the new system.

### For New Components

When creating new dashboard components that need filtering:

1. Wrap with `DashboardFilterProvider`
2. Use `useApplyDashboardFilter` hook
3. Display filter status with `DashboardFilterDisplay`
4. Test with different filter combinations

## Support

For issues or questions about the multi-dashboard feature:

1. Check this documentation
2. Review component examples
3. Test with debug mode enabled
4. Contact the development team
