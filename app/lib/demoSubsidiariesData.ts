// Demo subsidiaries data for Tables page
// Provides 3 realistic subsidiaries for multi-entity tracking

export interface DemoSubsidiary {
  id: string;
  name: string;
  fullname: string;
  legalname: string;
  parent: string | null;
  parent_name: string | null;
  currency: string;
  currency_name: string;
  country: string;
  isinactive: boolean;
  issummary: boolean;
}

export const getDemoSubsidiariesData = () => {
  return {
    subsidiaries: [
      {
        id: "sub-1",
        name: "Demo Corp US",
        fullname: "Demo Corp US",
        legalname: "Demo Corporation United States Inc.",
        parent: null,
        parent_name: null,
        currency: "1",
        currency_name: "USD",
        country: "United States",
        isinactive: false,
        issummary: false,
      },
      {
        id: "sub-2",
        name: "Demo Corp EU",
        fullname: "Demo Corp EU",
        legalname: "Demo Corporation Europe Limited",
        parent: null,
        parent_name: null,
        currency: "2",
        currency_name: "EUR",
        country: "United Kingdom",
        isinactive: false,
        issummary: false,
      },
      {
        id: "sub-3",
        name: "Demo Corp Asia",
        fullname: "Demo Corp Asia",
        legalname: "Demo Corporation Asia Pte Ltd",
        parent: null,
        parent_name: null,
        currency: "3",
        currency_name: "SGD",
        country: "Singapore",
        isinactive: false,
        issummary: false,
      },
    ],
  };
};
