export type OrgRole = "admin" | "member";

export type Organization = {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Membership = {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrgRole;
  created_at: string;
};

export type CurrentOrg = {
  organization: Organization;
  membership: Membership;
};
