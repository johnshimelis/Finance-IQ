// Demo classes data for Tables page
// Provides 10 realistic classes for project/product line tracking

export interface DemoClass {
  id: string;
  name: string;
  fullname: string;
  parent: string | null;
  parent_name: string | null;
  isinactive: boolean;
  issummary: boolean;
  subsidiarylist: string[];
}

export const getDemoClassesData = () => {
  return {
    classes: [
      {
        id: "class-1",
        name: "Product Development",
        fullname: "Product Development",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: true,
        subsidiarylist: ["sub-1", "sub-2"],
      },
      {
        id: "class-1-1",
        name: "Software Engineering",
        fullname: "Product Development : Software Engineering",
        parent: "class-1",
        parent_name: "Product Development",
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2"],
      },
      {
        id: "class-1-2",
        name: "Product Design",
        fullname: "Product Development : Product Design",
        parent: "class-1",
        parent_name: "Product Development",
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2"],
      },
      {
        id: "class-2",
        name: "Marketing",
        fullname: "Marketing",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: true,
        subsidiarylist: ["sub-1", "sub-2", "sub-3"],
      },
      {
        id: "class-2-1",
        name: "Digital Marketing",
        fullname: "Marketing : Digital Marketing",
        parent: "class-2",
        parent_name: "Marketing",
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2"],
      },
      {
        id: "class-2-2",
        name: "Content Marketing",
        fullname: "Marketing : Content Marketing",
        parent: "class-2",
        parent_name: "Marketing",
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1"],
      },
      {
        id: "class-3",
        name: "Sales Operations",
        fullname: "Sales Operations",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2", "sub-3"],
      },
      {
        id: "class-4",
        name: "Customer Success",
        fullname: "Customer Success",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2"],
      },
      {
        id: "class-5",
        name: "Research and Development",
        fullname: "Research and Development",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1"],
      },
      {
        id: "class-6",
        name: "Corporate",
        fullname: "Corporate",
        parent: null,
        parent_name: null,
        isinactive: false,
        issummary: false,
        subsidiarylist: ["sub-1", "sub-2", "sub-3"],
      },
    ],
  };
};
