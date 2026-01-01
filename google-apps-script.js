
/**
 * Google Apps Script for Erawan Smart Dashboard (Professional Version)
 * Version: 2.1 (A-E Parking Support + Detailed History Log)
 */

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const liveSheet = ss.getSheetByName("Live_Status") || ss.getSheets()[0];
  const lastRow = liveSheet.getLastRow();
  
  if (lastRow === 0) {
    return ContentService.createTextOutput(JSON.stringify({}))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  const data = liveSheet.getRange(1, 1, lastRow, 2).getValues();
  const result = {};
  
  data.forEach(row => {
    const key = row[0];
    let value = row[1];
    // ตรวจสอบข้อมูลที่เป็น JSON string เพื่อแปลงกลับเป็น Object
    if (typeof value === 'string' && (value.startsWith('[') || value.startsWith('{'))) {
      try { value = JSON.parse(value); } catch (err) { /* Not JSON */ }
    }
    result[key] = value;
  });
  
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(30000); // กันคนส่งพร้อมกันข้อมูลหาย
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const contents = e.postData.contents;
    const body = JSON.parse(contents);
    
    // --- 1. จัดการข้อมูลหน้าหลัก (Live_Status) ---
    const liveSheet = ss.getSheetByName("Live_Status") || ss.insertSheet("Live_Status");
    const updates = {
      parkName: body.parkName,
      parkLogo: body.parkLogo,
      totalTourists: body.totalTourists,
      vehiclesIn: body.vehiclesIn,
      totalTents: body.totalTents,
      totalPeopleInCamping: body.totalPeopleInCamping,
      lastUpdate: body.lastUpdate,
      waterfalls_json: JSON.stringify(body.waterfalls),
      campingZones_json: JSON.stringify(body.campingZones),
      parkingAreas_json: JSON.stringify(body.parkingAreas),
      safety_json: JSON.stringify(body.safety),
      announcements_json: JSON.stringify(body.announcements)
    };

    let liveKeys = [];
    if (liveSheet.getLastRow() > 0) {
      liveKeys = liveSheet.getRange(1, 1, liveSheet.getLastRow(), 1).getValues().map(r => r[0].toString());
    }

    for (let key in updates) {
      const rowIndex = liveKeys.indexOf(key);
      if (rowIndex > -1) {
        liveSheet.getRange(rowIndex + 1, 2).setValue(updates[key]);
      } else {
        liveSheet.appendRow([key, updates[key]]);
        liveKeys.push(key);
      }
    }

    // --- 2. บันทึกประวัติละเอียด (History_Log) ---
    const logSheet = ss.getSheetByName("History_Log") || ss.insertSheet("History_Log");
    const timestamp = new Date().toLocaleString("th-TH");
    
    // แตกข้อมูลลานจอดและน้ำตกเป็นคอลัมน์เพื่อวิเคราะห์ภายหลัง
    const parkingStatus = body.parkingAreas.map(p => p.status);
    const waterfallStatuses = body.waterfalls.map(w => w.status);
    const zoneCounts = body.campingZones.map(z => z.tentCount);
    
    const finalRowData = [
      timestamp, 
      body.parkName, 
      body.lastUpdate, 
      body.totalTourists, 
      body.vehiclesIn, 
      body.totalTents, 
      body.totalPeopleInCamping,
      ...waterfallStatuses, 
      ...zoneCounts, 
      ...parkingStatus,
      body.safety.teamStatus,
      body.safety.minorCases,
      body.safety.majorCases,
      body.safety.caseSummary
    ];

    // สร้าง Header ถ้ายังไม่มี
    if (logSheet.getLastRow() === 0) {
      const wfHeaders = body.waterfalls.map(w => "น้ำตก: " + w.level);
      const zoneHeaders = body.campingZones.map(z => "เต็นท์: " + z.name);
      const parkingHeaders = body.parkingAreas.map(p => "ลานจอด: " + p.name);
      
      const headers = [
        "วัน-เวลา (บันทึก)", "หน่วยงาน", "เวลาอัปเดต", "นทท. (คน)", "รถ (คัน)", "เต็นท์ (หลัง)", "พักแรม (คน)",
        ...wfHeaders, ...zoneHeaders, ...parkingHeaders,
        "สถานะทีมกู้ภัย", "ปฐมพยาบาล (เคสเบา)", "เคสหนัก", "สรุปเหตุการณ์"
      ];
      logSheet.appendRow(headers);
      logSheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#111827").setFontColor("#FFFFFF").setHorizontalAlignment("center");
      logSheet.setFrozenRows(1);
    }

    logSheet.appendRow(finalRowData);
    logSheet.getRange(logSheet.getLastRow(), 1, 1, finalRowData.length).setHorizontalAlignment("center");

    return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
