// CMS cards retain their own summaries. These keys are internal detail IDs.
type CaseCopy = { title: string; description: string; heading: string; intro: string; body: string }

const examples = new Map<string, CaseCopy>([
  ['solution-proposal', {
    title: "Technical Proposal Example: Word + 2 Excel Trackers | Noumi",
    description: "Review a technical proposal in Word and two Excel trackers for the AsterVale RFP. See how the draft discloses the AV-026 gap and what the buyer must confirm.",
    heading: "Technical Proposal Example for an RFP",
    intro: "See how Noumi, an AI workspace for presales teams, turned nine AsterVale bid files into a technical proposal in Word and two Excel trackers. Follow one gap to §2.26.",
    body: `## How do the three files fit together?

Noumi used the RFP, buyer Q&A, quote and initial matrix to draft the technical proposal. The two Excel trackers link the buyer’s requirements to the Word sections reviewers need to check.

| File | What to review |
| --- | --- |
| Word proposal draft | Does the draft explain the architecture, disclose gaps and match the quote? |
| Buyer checklist (Excel) | Do all 56 buyer IDs point to the right Word sections? |
| RFP response matrix (Excel) | Does each of the 77 requirements have a response or an open action? |

### Why is AV-026 only partially met?

The [RFP compliance matrix example](/use-cases-library/rfp-compliance-matrix) marks AV-026 as partially met because administrators cannot centrally review private conversations. The Word draft discloses this limit in §2.26. The buyer still needs to confirm whether reviewing authorized evidence from shared project files would meet the requirement.

## What should reviewers check before submission?

Before submitting the technical proposal, check the architecture and access controls against the proposed deployment and product version. Keep AV-026 open in both trackers until the buyer responds. For revision and approval workflows, compare [proposal management software](https://noumi.ai/blog/proposal-management-software-for-presales-teams).`,
  }],
  ['rfp-compliance-matrix', {
    title: "RFP Compliance Matrix Example: 77 Requirements | Noumi",
    description: "See how Noumi maps 77 RFP requirements in Excel and records 12 open items in Word so bid teams can review product gaps, buyer questions, and contract terms.",
    heading: "RFP Compliance Matrix Example in Excel",
    intro: "See how Noumi, an AI workspace for presales teams, mapped 77 AsterVale RFP requirements in Excel and flagged 12 open items for review in Word.",
    body: `## How did the team find gaps?

Noumi compared the AsterVale RFP and buyer checklist with five reference files. Each Excel row links a requirement to its source. The Word list separates six questions for the buyer from six contract terms for internal review.

### Why did AV-026 lead to Q-01?

The buyer requested central review of employee conversations. The product guide rules out central administrator access to private conversations, so AV-026 is partially met. Q-01 asks whether reviewing shared project files would satisfy the buyer.

## How does the gap affect the bid?

Check the product version and deployment before reusing an answer. Keep the exception open until the buyer responds. See the disclosure in the [Technical Proposal example](/use-cases-library/solution-proposal) or learn [how to use AI for RFP responses](https://noumi.ai/blog/how-to-use-ai-for-rfps).`,
  }],
  ['architecture-deployment-diagrams', {
    title: "AI Architecture Diagram Generator: 3 Views | Noumi",
    description: "See how one design document becomes three architecture diagrams for review. Check product layers, on-premises network zones and backup paths before reuse.",
    heading: "AI Architecture Diagram Generator for Presales Reviews",
    intro: "Explore three diagrams from a Word design document in Noumi, an AI workspace for solutions engineers. Review product layers, on-premises network zones and recovery paths.",
    body: `## Three views of one design

Noumi used Architecture Design Doc.docx to draw three views.

| View | What to review |
| --- | --- |
| Product layers | How do the layers interact, and which services support them? |
| Network zones | Which zones does each traffic flow cross? |
| Backup and recovery | When do backups run, and who can access them? |

### Which diagram fits the meeting?

Use the product view in a [customer presentation](/use-cases-library/sales-presentation). For the [Technical Proposal](/use-cases-library/solution-proposal), show where traffic crosses the DMZ, application zone and data zone. Ask the operations owner to check access to backups.

## What changes after a revision?

Moving a service behind a firewall can affect both traffic and backups. Trace the revised route in the topology, then check whether the recovery path still works. Have the architect confirm both diagrams against the latest design.`,
  }],
  ['requirement-change-impact', {
    title: "Change Impact Analysis Example Across 6 Files | Noumi",
    description: "Trace a contract approval change across six project files. See how a Markdown report flags affected requirements and inconsistent process steps for review.",
    heading: "Change Impact Analysis Example for a Contract Approval Change",
    intro: "Trace a change to a contract approval workflow across six project files. See how Noumi, an AI workspace for presales teams, flagged conflicting instructions in a Markdown report for the process owner.",
    body: `## What does the change affect?

Noumi compared a new clarification with the business and functional requirements, user stories, process diagram and earlier clarification notes. The report identifies which sections to add, revise or remove.

### Who approves the contract?

Trace the approval step from the [process diagram](/use-cases-library/ai-flowchart-generator) to the functional requirement and user story. Check that the [acceptance criteria](/resources/deliverable-expectations-and-acceptance-criteria) name the same approver. If two files name different approvers, ask the process owner to confirm the decision before editing either file.

## How do you close the review?

The contract approval impact report flags dependencies across six files. Reviewers must update the affected documents and approve the new baseline. Run a [requirements traceability check](/use-cases-library/requirements-traceability-matrix) to catch references that still point to the old workflow.`,
  }],
  ['customer-evaluation-deck', {
    title: "Sales Presentation Example: 10 Slides and PDF | Noumi",
    description: "Review an editable 10-slide PowerPoint and matching PDF for AsterVale. See how the team presents two workflows, value assumptions and open pilot decisions.",
    heading: "Sales Presentation Example for a Customer Evaluation",
    intro: "See how Noumi, an AI workspace for presales teams, turned AsterVale’s proposal, talk track and ROI model into a 10-slide PowerPoint with speaker notes and a matching PDF.",
    body: `## What does the buyer see?

The sales presentation uses the [AsterVale Technical Proposal](/use-cases-library/solution-proposal) and meeting talk track to connect the buyer’s goals to two workflow demonstrations. The closing slides give the team a decision to discuss and criteria for a pilot.

### How should you read slide 8?

Slide 8 of the AsterVale sales presentation shows two first-year projections based on the [ROI model](/use-cases-library/roi-calculator). Keep the assumptions beside each estimate. On slides 9 and 10, confirm the pilot criteria and flag questions the buyer still needs to answer.

## Which version should you send?

If the scope or quote changes, update the PowerPoint and compare the speaker notes with the revised figures. Export a fresh PDF from the approved deck so the buyer sees the same numbers you presented.`,
  }],
])

export function caseExample(slug: string) {
  return examples.get(slug)
}
