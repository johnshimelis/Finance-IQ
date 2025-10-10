// Demo locations data for Tables page
// Provides 5 realistic locations for geographic tracking

export interface DemoLocation {
  id: string;
  name: string;
  fullname: string;
  parent: string | null;
  parent_name: string | null;
  isinactive: boolean;
  issummary: boolean;
  address: string;
  city: string;
  state: string;
  country: string;
}

export const getDemoLocationsData = () => {
  return {
    locations: [
      {
        id: "loc-1",
        name: "New York HQ",
        fullname: "New York HQ",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        address: "350 Fifth Avenue",
        city: "New York",
        state: "NY",
        country: "United States",
      },
      {
        id: "loc-2",
        name: "San Francisco Office",
        fullname: "San Francisco Office",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        address: "50 California Street",
        city: "San Francisco",
        state: "CA",
        country: "United States",
      },
      {
        id: "loc-3",
        name: "London Branch",
        fullname: "London Branch",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        address: "1 Canada Square",
        city: "London",
        state: "England",
        country: "United Kingdom",
      },
      {
        id: "loc-4",
        name: "Singapore Office",
        fullname: "Singapore Office",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        address: "1 Marina Boulevard",
        city: "Singapore",
        state: "Singapore",
        country: "Singapore",
      },
      {
        id: "loc-5",
        name: "Austin Tech Hub",
        fullname: "Austin Tech Hub",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        address: "123 Congress Avenue",
        city: "Austin",
        state: "TX",
        country: "United States",
      },
    ],
  };
};
