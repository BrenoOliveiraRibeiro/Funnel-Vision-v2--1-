const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const AD_ACCOUNT_ID = "1368034456891155";
const META_API_VERSION = "v21.0";
const BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;

function upgradeThumbUrl(url: string): string {
  if (!url) return "";
  return url.replace(/stp=.*?&/, "stp=dst-jpg_s720x720&");
}

function extractVideoUrlFromPreview(previewBody: string): string {
  if (!previewBody) return "";
  const normalized = previewBody.replace(/\\\//g, "/").replace(/&amp;/g, "&");
  const hdMatch = normalized.match(/"hd_src"\s*:\s*"([^"]+)"/i);
  if (hdMatch?.[1]) return hdMatch[1];
  const sdMatch = normalized.match(/"sd_src"\s*:\s*"([^"]+)"/i);
  if (sdMatch?.[1]) return sdMatch[1];
  const directMp4Match = normalized.match(/https?:\/\/[^"'\s]+\.mp4[^"'\s]*/i);
  if (directMp4Match?.[0]) return directMp4Match[0];
  return "";
}

/** Fetch with retry for transient Meta API errors */
async function fetchWithRetry(url: string, retries = 2): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url);
    
    // If success or client error (4xx except 429), return immediately
    if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
      return res;
    }
    
    // Check for transient errors (5xx, 429, or "temporarily unavailable")
    if (attempt < retries) {
      const cloned = res.clone();
      let bodyText = "";
      try { bodyText = await cloned.text(); } catch {}
      const isTransient = res.status >= 500 || res.status === 429 || 
        bodyText.toLowerCase().includes("temporarily unavailable") ||
        bodyText.toLowerCase().includes("please reduce the amount");
      
      if (isTransient) {
        const delay = (attempt + 1) * 2000 + Math.random() * 1000;
        console.log(`Meta API transient error (${res.status}), retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/${retries})...`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
    }
    
    return res;
  }
  // Should not reach here, but return last attempt
  return fetch(url);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("META_ADS_ACCESS_TOKEN");
    if (!accessToken) throw new Error("META_ADS_ACCESS_TOKEN not configured");

    const url = new URL(req.url);
    const endpoint = url.searchParams.get("endpoint") || "overview";
    const datePreset = url.searchParams.get("date_preset") || "";
    const since = url.searchParams.get("since") || "";
    const until = url.searchParams.get("until") || "";
    const timeIncrement = url.searchParams.get("time_increment") || "1";
    const campaignFilter = url.searchParams.get("campaign_name") || "";
    const campaignStageFilter = url.searchParams.get("campaign_stage") || "";
    const adsetFilter = url.searchParams.get("adset_name") || "";
    const adFilter = url.searchParams.get("ad_name") || "";

    // Build date params
    let dateParams = "";
    if (since && until) {
      dateParams = `&time_range={"since":"${since}","until":"${until}"}`;
    } else {
      dateParams = `&date_preset=${datePreset || "last_14d"}`;
    }

    // Support pipe-separated campaign variants for region-grouped funnels
    const campaignVariants = campaignFilter ? campaignFilter.split("|") : [""];

    // Build filtering array for a specific campaign variant
    function buildFilterArr(variant: string, campaignOnly = false): Array<{field: string; operator: string; value: string}> {
      const campaignField = campaignOnly ? "name" : "campaign.name";
      const arr: Array<{field: string; operator: string; value: string}> = [];
      if (variant) arr.push({ field: campaignField, operator: "CONTAIN", value: variant });
      if (campaignStageFilter) arr.push({ field: campaignField, operator: "CONTAIN", value: campaignStageFilter });
      if (!campaignOnly) {
        if (adsetFilter) arr.push({ field: "adset.name", operator: "CONTAIN", value: adsetFilter });
        if (adFilter) arr.push({ field: "ad.name", operator: "CONTAIN", value: adFilter });
      }
      return arr;
    }

    // Fetch with variant handling: parallel requests for each pipe-separated variant, merge results
    async function fetchAllVariants(
      buildUrl: (filteringParam: string) => string,
      campaignOnly = false,
    ): Promise<any[]> {
      const results = await Promise.all(campaignVariants.map(async (v) => {
        const filters = buildFilterArr(v, campaignOnly);
        const filteringParam = `&filtering=${encodeURIComponent(JSON.stringify(filters))}`;
        const fetchUrl = buildUrl(filteringParam);
        const res = await fetchWithRetry(fetchUrl);
        const json = await res.json();
        if (json.error) throw new Error(json.error.message);
        return json.data || [];
      }));
      return results.flat();
    }

    let data;

    if (endpoint === "overview") {
      const insights = await fetchAllVariants((fp) =>
        `${BASE_URL}/act_${AD_ACCOUNT_ID}/insights?fields=campaign_name,spend,impressions,clicks,ctr,cpm,cpc,actions,action_values,cost_per_action_type&level=campaign${dateParams}${fp}&limit=500&access_token=${accessToken}`
      );
      data = { type: "overview", insights };

    } else if (endpoint === "daily") {
      const insights = await fetchAllVariants((fp) =>
        `${BASE_URL}/act_${AD_ACCOUNT_ID}/insights?fields=campaign_name,spend,impressions,clicks,actions,action_values&level=campaign${dateParams}${fp}&time_increment=${timeIncrement}&limit=500&access_token=${accessToken}`
      );
      data = { type: "daily", insights };

    } else if (endpoint === "campaigns") {
      const allCampaigns: any[] = [];
      for (const variant of campaignVariants) {
        const filters = buildFilterArr(variant, true);
        const filteringParam = `&filtering=${encodeURIComponent(JSON.stringify(filters))}`;
        let nextUrl: string | null = `${BASE_URL}/act_${AD_ACCOUNT_ID}/campaigns?fields=id,name,status${filteringParam}&limit=500&access_token=${accessToken}`;
        while (nextUrl) {
          const res = await fetchWithRetry(nextUrl);
          const json = await res.json();
          if (json.error) throw new Error(json.error.message);
          allCampaigns.push(...(json.data || []));
          nextUrl = json.paging?.next || null;
        }
      }
      // Deduplicate by campaign id
      const seen = new Set<string>();
      const campaigns = allCampaigns.filter(c => {
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      });
      data = { type: "campaigns", campaigns };

    } else if (endpoint === "adsets") {
      const fields = "campaign_name,adset_id,adset_name,spend,impressions,clicks,ctr,actions,action_values,cost_per_action_type";
      const insights = await fetchAllVariants((fp) =>
        `${BASE_URL}/act_${AD_ACCOUNT_ID}/insights?fields=${fields}&level=adset${dateParams}${fp}&limit=500&access_token=${accessToken}`
      );
      data = { type: "adsets", insights };

    } else if (endpoint === "ads") {
      const fields = "campaign_name,ad_id,ad_name,adset_name,spend,impressions,clicks,ctr,actions,action_values,cost_per_action_type";
      const allInsights = await fetchAllVariants((fp) =>
        `${BASE_URL}/act_${AD_ACCOUNT_ID}/insights?fields=${fields}&level=ad${dateParams}${fp}&limit=500&access_token=${accessToken}`
      );

      // Fetch ad creatives for each ad
      const adIds = allInsights.map((d: any) => d.ad_id).filter(Boolean);
      const creativeMap: Record<string, { thumbnail_url: string; image_url: string; video_url: string; preview_url: string; body: string; title: string }> = {};

      if (adIds.length > 0) {
        const uniqueAdIds = [...new Set(adIds)] as string[];
        const batchPromises = uniqueAdIds.map(async (adId: string) => {
          try {
            const adFieldsUrl = `${BASE_URL}/${adId}?fields=name,creative.fields(id,thumbnail_url,image_url,video_id,body,title,object_story_spec)&access_token=${accessToken}`;
            const cRes = await fetchWithRetry(adFieldsUrl, 1);
            const cJson = await cRes.json();

            let creative = cJson?.creative || {};

            if (!creative.id) {
              const altUrl = `${BASE_URL}/${adId}/adcreatives?fields=id,thumbnail_url,image_url,video_id,body,title,object_story_spec&access_token=${accessToken}`;
              const altRes = await fetchWithRetry(altUrl, 1);
              const altJson = await altRes.json();
              if (altJson?.data?.[0]) creative = altJson.data[0];
            }

            const imageUrl = creative.image_url || "";
            const thumb = upgradeThumbUrl(creative.thumbnail_url || imageUrl || "");
            const body = creative.body || creative.object_story_spec?.link_data?.message || creative.object_story_spec?.video_data?.message || "";
            const title = creative.title || creative.object_story_spec?.link_data?.name || creative.object_story_spec?.video_data?.title || "";

            let videoUrl = "";
            const videoId = creative.video_id || creative.object_story_spec?.video_data?.video_id;
            if (videoId) {
              try {
                const vRes = await fetchWithRetry(`${BASE_URL}/${videoId}?fields=source,permalink_url&access_token=${accessToken}`, 1);
                const vJson = await vRes.json();
                videoUrl = vJson?.source || "";
              } catch (_) { /* skip */ }
            }

            let previewUrl = "";
            try {
              const pRes = await fetchWithRetry(`${BASE_URL}/${adId}/previews?ad_format=DESKTOP_FEED_STANDARD&access_token=${accessToken}`, 1);
              const pJson = await pRes.json();
              const previewBody = pJson?.data?.[0]?.body || "";

              const iframeMatch = previewBody.match(/<iframe[^>]+src=["']([^"']+)["']/i);
              if (iframeMatch?.[1]) {
                const rawPreviewUrl = iframeMatch[1].replace(/&amp;/g, "&");
                previewUrl = rawPreviewUrl
                  .replace("https://business.facebook.com/ads/api/preview_iframe.php", "https://www.facebook.com/ads/api/preview_iframe.php")
                  .replace("//business.facebook.com/ads/api/preview_iframe.php", "//www.facebook.com/ads/api/preview_iframe.php");
              }

              if (!videoUrl) {
                videoUrl = extractVideoUrlFromPreview(previewBody);
              }
            } catch (_) { /* skip */ }

            creativeMap[adId] = {
              thumbnail_url: thumb || upgradeThumbUrl(imageUrl),
              image_url: imageUrl || thumb,
              video_url: videoUrl,
              preview_url: previewUrl,
              body,
              title,
            };
          } catch (_) { /* skip */ }
        });
        await Promise.all(batchPromises);
      }

      const enrichedInsights = allInsights.map((d: any) => ({
        ...d,
        thumbnail_url: creativeMap[d.ad_id]?.thumbnail_url || "",
        image_url: creativeMap[d.ad_id]?.image_url || "",
        video_url: creativeMap[d.ad_id]?.video_url || "",
        preview_url: creativeMap[d.ad_id]?.preview_url || "",
        body: creativeMap[d.ad_id]?.body || "",
        creative_title: creativeMap[d.ad_id]?.title || "",
      }));

      data = { type: "ads", insights: enrichedInsights };

    } else {
      throw new Error(`Unknown endpoint: ${endpoint}`);
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error("Meta Ads API error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
