
import { GoogleGenAI } from "@google/genai";

// Fixed: Initialize GoogleGenAI with process.env.API_KEY directly as per naming guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getSmartSummary = async (parkData: any) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `สรุปสถานการณ์ท่องเที่ยวอุทยานแห่งชาติเอราวัณจากข้อมูลนี้: 
      นักท่องเที่ยว: ${parkData.totalTourists} คน
      ลานกางเต็นท์: ${parkData.totalPeopleInCamping} คน
      สถานะน้ำตก: ${JSON.stringify(parkData.waterfalls)}
      คำแนะนำควรสั้นๆ กระชับ เพื่อให้นักท่องเที่ยวตัดสินใจได้ทันที`,
      config: {
        systemInstruction: "คุณเป็นผู้ช่วยอัจฉริยะของอุทยานแห่งชาติเอราวัณ สรุปสถานการณ์แบบกระชับ (ไม่เกิน 3 ข้อ) เป็นภาษาไทย",
        temperature: 0.7,
      },
    });
    // Fixed: Accessed .text property directly (correct usage for GenerateContentResponse)
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "ไม่สามารถดึงข้อมูลสรุปอัจฉริยะได้ในขณะนี้";
  }
};
