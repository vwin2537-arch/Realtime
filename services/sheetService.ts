
import { ParkData } from "../types";

export const fetchParkDataFromSheet = async (webAppUrl: string): Promise<ParkData | null> => {
  if (!webAppUrl || !webAppUrl.startsWith('https://script.google.com')) {
    console.warn("Invalid Google Apps Script URL provided.");
    return null;
  }

  try {
    const response = await fetch(webAppUrl, { 
      method: 'GET',
      cache: 'no-store' 
    });

    if (!response.ok) {
      console.error(`Sheet service error: Received status ${response.status}`);
      return null;
    }
    
    const rawData = await response.json();
    if (!rawData || Object.keys(rawData).length === 0) return null;

    const parseField = (field: any) => {
      if (typeof field === 'string') {
        try { 
          const parsed = JSON.parse(field); 
          return Array.isArray(parsed) ? parsed : [];
        } catch (e) { 
          return []; 
        }
      }
      return Array.isArray(field) ? field : [];
    };

    return {
      parkName: rawData.parkName || 'อุทยานแห่งชาติเอราวัณ',
      parkLogo: rawData.parkLogo || 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Thai_National_Parks_Seal.svg/1200px-Thai_National_Parks_Seal.svg.png',
      lastUpdate: rawData.lastUpdate || '--:--',
      totalTourists: Number(rawData.totalTourists) || 0,
      vehiclesIn: Number(rawData.vehiclesIn) || 0,
      totalTents: Number(rawData.totalTents) || 0,
      totalPeopleInCamping: Number(rawData.totalPeopleInCamping) || 0,
      waterfalls: parseField(rawData.waterfalls_json),
      campingZones: parseField(rawData.campingZones_json),
      parkingAreas: parseField(rawData.parkingAreas_json),
      safety: typeof rawData.safety_json === 'string' ? JSON.parse(rawData.safety_json) : (rawData.safety_json || { majorIncidents: 'ไม่มี', minorCases: 0, majorCases: 0, teamStatus: 'พร้อมปฏิบัติงาน', caseSummary: 'สถานการณ์ปกติ' }),
      announcements: parseField(rawData.announcements_json)
    };
  } catch (error) {
    // Gracefully handle "Failed to fetch" which usually happens if script is not published for "Anyone"
    console.error("Fetch failure (possible CORS/deployment issue):", error);
    return null;
  }
};

export const saveParkDataToSheet = async (webAppUrl: string, data: ParkData): Promise<boolean> => {
  if (!webAppUrl || !webAppUrl.includes('/exec')) {
    console.error("Invalid Save URL: Must be a deployed Web App /exec URL");
    return false;
  }

  try {
    // Google Apps Script requires POST for state change, and no-cors mode allows cross-origin 
    // submission even without preflight support on Apps Script side.
    await fetch(webAppUrl, {
      method: 'POST',
      mode: 'no-cors', 
      headers: {
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify(data),
    });
    
    // mode: no-cors results in an opaque response, so we assume success if no exception is thrown
    return true;
  } catch (error) {
    console.error("Save failure:", error);
    return false;
  }
};
