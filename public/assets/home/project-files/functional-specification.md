# ProjectHub Project Management System — Functional Specification Document

> Audience: Business owners, project managers, operations team
> Version: v1.0 (based on prototype, 2026-06)

---

## 1. System Overview

ProjectHub is a full project-lifecycle management platform designed for software implementation companies. The system covers the complete process from project initiation, execution, and monitoring through to delivery, helping teams centrally manage multiple client projects, track progress, timesheets, risks, and changes in real time, and share read-only progress reports with clients.

**Login method**: One-click authorization login via Feishu (Lark) account, eliminating the need to remember a separate password. Once an administrator pre-creates an account in the system, a member's first Feishu login automatically activates it.

---

## 2. User Roles

| Role | Description |
|------|------|
| **Super Admin** | Has full permissions; can manage users, view data across the entire team, and operate on all projects |
| **Team Member** | Views and operates on assigned projects, logs personal timesheets, and manages own tasks |

---

## 3. System Navigation Structure

The system has a fixed navigation sidebar on the left, divided into three perspectives:

### My View
A personal workspace focused on the projects and to-dos the user is involved in.

| Menu Item | Purpose |
|--------|------|
| My Projects | View all projects the user participates in and their progress overview |
| My To-Dos | Aggregates all incomplete tasks assigned to the user |
| My Timesheet | View and log personal timesheet records |

### Team View
(Visible only to admins, or team leads with permission)

| Menu Item | Purpose |
|--------|------|
| Project Management | Full project list, supporting filtering, search, and quick access to project details |
| Project Dashboard | Multi-project summary view — traffic-light status, milestone timeline, timesheet overview, risk summary |
| Resource Allocation | View each team member's weekly timesheet allocation to identify over- or under-utilization |

### System
| Menu Item | Purpose |
|--------|------|
| User Management | Manage team member accounts; view and manage client sharing links |
| Progress Sharing | Displays the read-only project progress page corresponding to a given sharing link (for client access) |

---

## 4. Detailed Description of Core Functional Modules

### 4.1 My Projects

After logging in, a member sees by default the list of projects they participate in, with two sub-views:

- **Project Overview**: Displays each project as a card showing name, health status, overall progress, most recent milestone, and contracted hours consumption.
- **Milestone View**: Displays milestone nodes for all participating projects on a timeline, color-coded by status (Completed / In Progress / Upcoming / Overdue).

---

### 4.2 My To-Dos

Aggregates all incomplete tasks assigned to the current user. Supports filtering by priority (High/Medium/Low) and by project for focused processing.

Each to-do item displays: task name, associated project, due date, and priority tag.

---

### 4.3 My Timesheet

**Logging Hours**: Members record their daily working hours on this page.

- Select a date and enter hours worked (supports 0.5-hour precision)
- Select a source:
  - **Project Hours**: Linked to a specific project and milestone/task, with a selected hour type (Regular Development / Urgent Firefighting / Client Communication / Deployment & Implementation)
  - **Non-Project Hours**: Internal meetings, training, pre-sales support, administrative matters, etc.
- Additional remarks can be attached

**Viewing Records**: Displays timesheet entries on a weekly basis, showing date, project, type, hours, and remarks. Supports switching between weeks to view history, and supports CSV export.

---

### 4.4 Project Management (Project List)

Displays all projects in a table, with each row showing: project name, client, project manager, contract amount, contracted hours, phase, status, health indicator, and start/end date.

Supports filtering by status and phase, and keyword search. Clicking any row opens that project's detail page.

**Create Project**: Initiated via the "New Project" button in the top-right corner, where basic project information is entered (name, client, owner, contract dates, contract amount, contracted hours, etc.).

---

### 4.5 Project Details

Clicking a project opens its detail page. A top info bar displays key project attributes (client, owner, contract amount, delivery deadline, etc.), along with a summary of this week's health status (manually entered by the project manager).

The detail page organizes different dimensions of information via tabs:

#### Tab: Milestones & Tasks

The core execution view of the project, organized by milestone (phase); each milestone contains tasks, and each task supports subtasks.

**Milestone card** displays:
- Milestone name, planned start/end dates
- Number of completed tasks and overall progress percentage
- Health status (Healthy / Needs Attention / At Risk) — can be inferred automatically or manually overridden
- List of milestone deliverables (file name, link, type)
- Supports a "Client Confirmation" action (records client sign-off)

**Task list** shows in each row: task name, owner, planned start/end dates, planned hours, status (Not Started / In Progress / Blocked / Completed), and priority. Supports expanding subtasks.

- Clicking a task opens a detail panel on the right, showing full information and allowing edits
- Clicking a field allows inline editing directly in the list (name, date, status, etc.)
- Supports adding new milestones, tasks, and subtasks

#### Tab: Gantt Chart

Displays the planned time ranges of milestones and tasks on a horizontal timeline, supporting:
- Comparison of planned progress against baseline (shows a reference line for the original plan)
- Dependency arrows between tasks
- Switching the time granularity between week/month

#### Tab: Issues

Records specific problems identified during project execution (unexpected matters requiring resolution).

Each issue includes: title, description, severity (High/Medium/Low), type (Schedule/Technical/Resource, etc.), owner, planned resolution date, status (Open/In Progress/Closed), and resolution actions.

#### Tab: Risks

Records potential factors that may negatively affect the project (that have not yet occurred). The field structure is the same as Issues, for unified management and tracking.

#### Tab: Change Log

Records requirement or scope changes during the project, and tracks their impact on cost and hours.

Each change record includes: change type (Scope/Schedule/Cost/Resources & Technology/Other), description, impact scope, reason for change, estimated impact on hours (person-days), whether it involves a commercial adjustment (additional payment), additional amount, submitter, approver, and status (Under Review/Approved/Rejected/On Hold/Implemented).

Bottom of the page summarizes: total changed hours, total additional commercial amount.

#### Tab: Timesheet

Views timesheet statistics for the project from a team perspective, with the ability to switch between "Team Hours" and "Individual Hours" views.

- **Team Hours**: Shows the aggregated hours of each member on this project, along with the consumption progress of the project's contracted hours
- **Individual Hours**: Shows the detailed timesheet entries of a specific member, with CSV export support

#### Tab: Project Members

Manages the team members participating in the project, showing name, role, and email, with support for adding or removing members.

#### Tab: Subcontracting Management (Optional)

For projects with outsourcing/subcontracting needs, this module can be enabled. Records:
- Subcontractor information (name, contact person, contract amount, signing date)
- Subcontract milestone nodes (name, planned completion date, actual completion date, status)
- Payment milestones (milestone name, amount, payment terms, payment status)

---

### 4.6 Project Dashboard

A multi-project summary dashboard for team leads, containing four sub-views:

#### Traffic Light Dashboard
Displays the health status of all projects in a table, with each row containing:

- 🔴/🟡/🟢 Health status indicator
- Project name, delivery deadline
- Overall progress bar
- Next milestone status (On Track / Upcoming / Overdue)
- Owner
- Health summary (this week's status note entered by the project manager)
- Contracted hours consumption progress
- Last data update time (a warning is flagged if not updated for over 7 days)
- Number of change orders

Supports filtering by health status (All/At Risk/Needs Attention/Healthy) and search.

#### Milestone Timeline
Displays the distribution of all projects' milestone nodes on a calendar grid, with support for paging forward/backward through different time periods. A collapsible block at the top summarizes milestones due this week (including overdue and upcoming), noting the corresponding progress and owner. If multiple project milestones are concentrated for delivery in the same week, the system flags a resource-conflict warning.

#### Timesheet Overview
- Summarizes the team's total hours for the month, average hours per person, and the number of people who have not logged hours
- Displays each project's monthly hour consumption and contracted-hours progress, grouped by project
- Displays each member's monthly hour distribution, grouped by member (stacked bar chart showing each person's allocation across different projects), flagging over-allocation (> quota) and under-allocation
- An overview table of contracted hours for all projects, including consumption rate, average monthly consumption rate, and over-allocation forecast

Supports filtering by month and Excel export.

#### Risk Summary
Aggregates all open risks and issues across projects, filterable by severity (High/Medium/Low), for at-a-glance identification of the items needing the most attention. Displays the associated project, severity, type, description, owner, planned resolution date, and current status.

---

### 4.7 Resource Allocation

A person × week timesheet allocation matrix that lets administrators quickly understand each team member's workload saturation.

- Each cell displays the person's project names and total hours for that week
- Color coding: Green (45–48h, normal), Orange (< 45h, under-allocated), Red (> 48h, over-allocated)
- A conflict alert banner at the top reports specific instances of over- and under-allocation by person and week
- Supports switching between "Last 6 weeks" and "Last 4 weeks", and supports export

---

### 4.8 User Management

Divided into two tabs:

#### Member Management
Manages internal team accounts:

- View all members, including name, email, Feishu binding status, account role (Super Admin / Team Member), and account status (Enabled / Pending Activation / Disabled)
- **Add User**: Enter name, email, and role to create an account (initially "Pending Activation"; automatically activated upon first Feishu login)
- **Disable/Enable**: Can suspend or restore a member's account access at any time
- Supports filtering by role and status

#### External Access
Centrally manages all read-only links shared with clients:

- Displays the associated project, access scope (visible data range), creator, creation time, last accessed time, expiration date, and current status
- Links nearing expiration are flagged in orange as a renewal reminder
- Actions: copy link, renew (extend expiration), revoke (invalidate immediately)
- Statistics panel: number of active links, number of visits in the last 30 days, number of links nearing expiration

---

### 4.9 Progress Sharing (Client Read-Only Page)

After a project manager generates a sharing link, the client accesses it directly via browser without logging into the system. The page displays:

- Project name and a progress donut chart (overall completion percentage)
- Each milestone and its task list (task name, owner, status, due date)
- Recent update timeline
- A footer note stating "Data is synchronized in real time by ProjectHub"

**Configurable access scope**: When generating the link, the visible data scope can be selected (Milestones only / Milestones + Progress / All Data / Timesheet + Resources, or other combinations). Once a link expires or is revoked, access will be denied.

---

## 5. Key Business Rules

### Health Status (Traffic Light) Logic
The system automatically infers each project's health status based on milestone/task progress and overdue status:
- **🟢 Healthy**: Progress is on track, with no overdue items or only minor deviations
- **🟡 Needs Attention**: A milestone is upcoming (≤14 days) or there is minor schedule slippage
- **🔴 At Risk**: A milestone is overdue, or there is an unresolved high-severity risk/issue

A project manager can also manually override the health status on the project detail page, and enter a weekly summary (shown on the dashboard page).

### Contracted Hours Warning
- Consumption rate ≥ 60%: flagged as "Attention"
- Consumption rate ≥ 80%: flagged as "Warning", and the system highlights it in the Timesheet Overview

### Data Freshness
If a project's health summary has not been updated for more than 7 days, the corresponding row on the dashboard displays a "Data Outdated" warning, prompting the project manager to update it.

### Timesheet Logging Rules
- Precision is 0.5 hours
- If a single entry exceeds 10 hours, the system prompts the person logging hours to confirm
- Hours are categorized as "Project Hours" or "Non-Project Hours"; both count toward an individual's total hours for weekly compliance statistics
- When logging hours, the task dropdown list only shows milestones and tasks that are assigned to the user and not yet completed

---

## 6. Top Toolbar Functions

**Global Search**: Clicking the search box at the top allows searching for project names, milestones, tasks, members, etc., for quick navigation.

**Quick Create (+ Button)**: A dropdown menu containing: New Project, New Task, and Log Hours, for quick initiation.

**Notification Center**: Pushes real-time notifications, including: task due reminders, risk severity escalation, overdue milestones, pending change-order approvals, etc.

---

## 7. Typical Usage Scenarios

### Scenario 1: Project Manager's Daily Management
1. After logging in, go to "My Projects" to see which milestone nodes need attention this week
2. Enter a specific project's detail page to update task progress and fill in this week's health summary
3. If there is a client change request, submit a change request in the "Change Log" tab
4. Generate a read-only link via "Progress Sharing" and send it to the client to view the latest progress

### Scenario 2: Team Lead's Weekly Meeting Preparation
1. Go to "Project Dashboard → Traffic Light" to instantly see which projects are at risk
2. Click the "Risk Summary" tab to view high-severity risks across projects
3. Check the "Milestone Timeline" to confirm this week's delivery nodes
4. Check the "Timesheet Overview" to understand whether any project's contracted hours are at risk of being exceeded

### Scenario 3: Member Logging Hours
1. Go to "My Timesheet" or select "Log Hours" from the Quick Create menu
2. Select the date, enter the number of hours, and select the associated project and task
3. After submission, the hours are automatically rolled into the project's timesheet statistics

---

*This document is compiled based on the ProjectHub prototype (2026-06 version); actual functionality is subject to the official release version.*
