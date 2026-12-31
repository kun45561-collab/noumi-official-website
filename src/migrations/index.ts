import * as reviewCaseExamples from './20261231_010000_add_review_case_examples'
import * as projectWorkspaceCopy from './20261230_140000_project_workspace_copy'
import * as pageChanges from './20261228_100000_page_changes'
import * as updateSchema from './20261223_123300_update_schema'
import * as updateEditor from './20261223_121800_update_editor'
import * as updates from './20261223_120000_whats_new'
import * as pricingPage from './20261224_100000_add_pricing_page'
import * as reading from './20261223_100000_blog_reading'
import * as librarySubscriptions from './20261222_100000_library_subscriptions'
import * as bannerMetrics from './20261215_110000_banner_metrics'
import * as banners from './20261210_160000_banners'
import * as structuredUseCaseGuides from './20261211_200000_structure_use_case_guides'
import * as useCaseViewCounts from './20261211_190000_use_case_view_counts'
import * as removeOverviewQuickLinks from './20261211_183000_remove_library_overview_quick_links'
import * as capabilityGuides from './20261211_180000_lead_use_case_guides_with_deliverables'
import * as reviseLibraryBody from './20261211_160000_refine_use_case_library_body'
import * as rfpHeading from './20261211_143000_align_rfp_library_heading'
import * as rfpEditorial from './20261210_211000_refine_rfp_library_entry'
import * as expandCaseLibrary from './20261210_200000_expand_case_library'
import * as useCaseLibrary from './20261210_150000_use_case_library'
import * as backfillAbout from './20261202_170000_backfill_about'
import * as addLlmsTxt from './20261210_100000_add_llms_txt'
import * as alignFaqStructuredData from './20261211_100000_align_faq_structured_data'
import * as mcpApiKeys from './20261209_173000_mcp_api_keys'
import * as mcpPreferencesRelation from './20261209_195000_add_mcp_preferences_relation'
import * as useCasesSeo from './20261209_151000_use_cases_seo'
import * as aboutAlbumPhotos from './20261209_150000_about_album_photos'
import * as aboutLeaderPortraits from './20261201_170000_about_leader_portraits'
import * as aboutNarrative from './20261201_150000_about_narrative'
import * as aboutStory from './20261201_120000_about_story'
import * as notebookFaqs from './20261202_180000_notebooklm_faqs'
import * as compareFaqs from './20261202_130000_compare_faqs'
import * as comparePages from './20261201_190000_compare_pages'
import * as compareNavigation from './20261202_160000_compare_navigation'
import * as seoStructured from './20261016_102000_seo_structured_data'
import * as seoRoutes from './20261016_101000_seed_seo_routes'
import * as siteManagement from './20261016_100000_site_management'
import * as migration_20261013_100000_add_blog_structured_data from './20261013_100000_add_blog_structured_data'
import * as migration_20260422_085454_initial from './20260422_085454_initial'
import * as migration_20260422_180500_add_html_render_mode from './20260422_180500_add_html_render_mode'
import * as migration_20260422_182200_add_blog_html_card_fields from './20260422_182200_add_blog_html_card_fields'
import * as migration_20260423_020800_add_autosave_to_version_tables from './20260423_020800_add_autosave_to_version_tables'
import * as migration_20260423_091500_add_invite_requests_collection from './20260423_091500_add_invite_requests_collection'
import * as migration_20260424_142500_add_faq_legal_html_mode from './20260424_142500_add_faq_legal_html_mode'
import * as migration_20260430_095800_add_use_cases_page from './20260430_095800_add_use_cases_page'
import * as migration_20260511_142500_add_features_page from './20260511_142500_add_features_page'
import * as migration_20260511_151800_add_feature_pages_collection from './20260511_151800_add_feature_pages_collection'
import * as migration_20260525_132000_add_friendly_links from './20260525_132000_add_friendly_links'
import * as migration_20260525_160000_add_about_page from './20260525_160000_add_about_page'
import * as migration_20260526_104000_add_friendly_link_html_mode from './20260526_104000_add_friendly_link_html_mode'
import * as migration_20260923_100000_add_blog_markdown_content from './20260923_100000_add_blog_markdown_content'
import * as migration_20260923_120000_add_blog_faq_items from './20260923_120000_add_blog_faq_items'

export const migrations = [
  {
    up: migration_20260422_085454_initial.up,
    down: migration_20260422_085454_initial.down,
    name: '20260422_085454_initial',
  },
  {
    up: migration_20260422_180500_add_html_render_mode.up,
    down: migration_20260422_180500_add_html_render_mode.down,
    name: '20260422_180500_add_html_render_mode',
  },
  {
    up: migration_20260422_182200_add_blog_html_card_fields.up,
    down: migration_20260422_182200_add_blog_html_card_fields.down,
    name: '20260422_182200_add_blog_html_card_fields',
  },
  {
    up: migration_20260423_020800_add_autosave_to_version_tables.up,
    down: migration_20260423_020800_add_autosave_to_version_tables.down,
    name: '20260423_020800_add_autosave_to_version_tables',
  },
  {
    up: migration_20260423_091500_add_invite_requests_collection.up,
    down: migration_20260423_091500_add_invite_requests_collection.down,
    name: '20260423_091500_add_invite_requests_collection',
  },
  {
    up: migration_20260424_142500_add_faq_legal_html_mode.up,
    down: migration_20260424_142500_add_faq_legal_html_mode.down,
    name: '20260424_142500_add_faq_legal_html_mode',
  },
  {
    up: migration_20260430_095800_add_use_cases_page.up,
    down: migration_20260430_095800_add_use_cases_page.down,
    name: '20260430_095800_add_use_cases_page',
  },
  {
    up: migration_20260511_142500_add_features_page.up,
    down: migration_20260511_142500_add_features_page.down,
    name: '20260511_142500_add_features_page',
  },
  {
    up: migration_20260511_151800_add_feature_pages_collection.up,
    down: migration_20260511_151800_add_feature_pages_collection.down,
    name: '20260511_151800_add_feature_pages_collection',
  },
  {
    up: migration_20260525_132000_add_friendly_links.up,
    down: migration_20260525_132000_add_friendly_links.down,
    name: '20260525_132000_add_friendly_links',
  },
  {
    up: migration_20260525_160000_add_about_page.up,
    down: migration_20260525_160000_add_about_page.down,
    name: '20260525_160000_add_about_page',
  },
  {
    up: migration_20260526_104000_add_friendly_link_html_mode.up,
    down: migration_20260526_104000_add_friendly_link_html_mode.down,
    name: '20260526_104000_add_friendly_link_html_mode',
  },
  {
    up: migration_20260923_100000_add_blog_markdown_content.up,
    down: migration_20260923_100000_add_blog_markdown_content.down,
    name: '20260923_100000_add_blog_markdown_content',
  },
  {
    up: migration_20260923_120000_add_blog_faq_items.up,
    down: migration_20260923_120000_add_blog_faq_items.down,
    name: '20260923_120000_add_blog_faq_items',
  },
  {
    up: migration_20261013_100000_add_blog_structured_data.up,
    down: migration_20261013_100000_add_blog_structured_data.down,
    name: '20261013_100000_add_blog_structured_data',
  },
  { up: siteManagement.up, down: siteManagement.down, name: '20261016_100000_site_management' },
  { up: seoRoutes.up, down: seoRoutes.down, name: '20261016_101000_seed_seo_routes' },
  { up: seoStructured.up, down: seoStructured.down, name: '20261016_102000_seo_structured_data' },
  {
    up: compareNavigation.up,
    down: compareNavigation.down,
    name: '20261202_160000_compare_navigation',
  },
  { up: comparePages.up, down: comparePages.down, name: '20261201_190000_compare_pages' },
  { up: compareFaqs.up, down: compareFaqs.down, name: '20261202_130000_compare_faqs' },
  { up: aboutStory.up, down: aboutStory.down, name: '20261201_120000_about_story' },
  { up: aboutNarrative.up, down: aboutNarrative.down, name: '20261201_150000_about_narrative' },
  {
    up: aboutLeaderPortraits.up,
    down: aboutLeaderPortraits.down,
    name: '20261201_170000_about_leader_portraits',
  },
  { up: backfillAbout.up, down: backfillAbout.down, name: '20261202_170000_backfill_about' },
  { up: notebookFaqs.up, down: notebookFaqs.down, name: '20261202_180000_notebooklm_faqs' },
  {
    up: aboutAlbumPhotos.up,
    down: aboutAlbumPhotos.down,
    name: '20261209_150000_about_album_photos',
  },
  { up: useCasesSeo.up, down: useCasesSeo.down, name: '20261209_151000_use_cases_seo' },
  { up: mcpApiKeys.up, down: mcpApiKeys.down, name: '20261209_173000_mcp_api_keys' },
  {
    up: mcpPreferencesRelation.up,
    down: mcpPreferencesRelation.down,
    name: '20261209_195000_add_mcp_preferences_relation',
  },
  { up: addLlmsTxt.up, down: addLlmsTxt.down, name: '20261210_100000_add_llms_txt' },
  { up: useCaseLibrary.up, down: useCaseLibrary.down, name: '20261210_150000_use_case_library' },
  // Ordered before 20261210_200000 so fresh databases have every locked-document relation column.
  { up: banners.up, down: banners.down, name: '20261210_160000_banners' },
  {
    up: expandCaseLibrary.up,
    down: expandCaseLibrary.down,
    name: '20261210_200000_expand_case_library',
  },
  {
    up: rfpEditorial.up,
    down: rfpEditorial.down,
    name: '20261210_211000_refine_rfp_library_entry',
  },
  {
    up: alignFaqStructuredData.up,
    down: alignFaqStructuredData.down,
    name: '20261211_100000_align_faq_structured_data',
  },
  { up: rfpHeading.up, down: rfpHeading.down, name: '20261211_143000_align_rfp_library_heading' },
  {
    up: reviseLibraryBody.up,
    down: reviseLibraryBody.down,
    name: '20261211_160000_refine_use_case_library_body',
  },
  {
    up: capabilityGuides.up,
    down: capabilityGuides.down,
    name: '20261211_180000_lead_use_case_guides_with_deliverables',
  },
  {
    up: removeOverviewQuickLinks.up,
    down: removeOverviewQuickLinks.down,
    name: '20261211_183000_remove_library_overview_quick_links',
  },
  {
    up: useCaseViewCounts.up,
    down: useCaseViewCounts.down,
    name: '20261211_190000_use_case_view_counts',
  },
  {
    up: structuredUseCaseGuides.up,
    down: structuredUseCaseGuides.down,
    name: '20261211_200000_structure_use_case_guides',
  },
  { up: bannerMetrics.up, down: bannerMetrics.down, name: '20261215_110000_banner_metrics' },
  {
    up: librarySubscriptions.up,
    down: librarySubscriptions.down,
    name: '20261222_100000_library_subscriptions',
  },
  { up: reading.up, down: reading.down, name: '20261223_100000_blog_reading' },
  { up: updates.up, down: updates.down, name: '20261223_120000_whats_new' },
  { up: updateEditor.up, down: updateEditor.down, name: '20261223_121800_update_editor' },
  { up: updateSchema.up, down: updateSchema.down, name: '20261223_123300_update_schema' },
  {
    up: pricingPage.up,
    down: pricingPage.down,
    name: '20261224_100000_add_pricing_page',
  },
  { up: pageChanges.up, down: pageChanges.down, name: '20261228_100000_page_changes' },
  {
    up: projectWorkspaceCopy.up,
    down: projectWorkspaceCopy.down,
    name: '20261230_140000_project_workspace_copy',
  },
  {
    up: reviewCaseExamples.up,
    down: reviewCaseExamples.down,
    name: '20261231_010000_add_review_case_examples',
  },
]
