// Demo departments data for Tables page
// Provides 8 realistic departments for organizational tracking

export interface DemoDepartment {
  id: string;
  name: string;
  fullname: string;
  parent: string | null;
  parent_name: string | null;
  isinactive: boolean;
  issummary: boolean;
  subsidiarylist: string[];
}

export const getDemoDepartmentsData = () => {
  return {
    departments: [
      {
        id: "dept-1",
        name: "Engineering",
        fullname: "Engineering",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: true,
        subsidiarylist: ["sub-1", "sub-2"],
      },
      {
        id: "dept-1-1",
        name: "Frontend Development",
        fullname: "Engineering : Frontend Development",
        parent: "dept-1",
        parent_name: "Engineering",
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1"],
      },
      {
        id: "dept-1-2",
        name: "Backend Development",
        fullname: "Engineering : Backend Development",
        parent: "dept-1",
        parent_name: "Engineering",
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1"],
      },
      {
        id: "dept-2",
        name: "Finance",
        fullname: "Finance",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2", "sub-3"],
      },
      {
        id: "dept-3",
        name: "Human Resources",
        fullname: "Human Resources",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2", "sub-3"],
      },
      {
        id: "dept-4",
        name: "Operations",
        fullname: "Operations",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2"],
      },
      {
        id: "dept-5",
        name: "Sales",
        fullname: "Sales",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2", "sub-3"],
      },
      {
        id: "dept-6",
        name: "Marketing",
        fullname: "Marketing",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2"],
      },
    ],
  };
};
