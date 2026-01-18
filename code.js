/**
 * وظيفة doGet لعرض الصفحة الرئيسية (Index.html)
 */
function doGet() {
    return HtmlService.createTemplateFromFile('Index')
      .evaluate() // تغيير من createHtmlOutputFromFile إلى evaluate
      .setTitle('نظام إدارة هامبا جوس')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * تهيئة النظام وإنشاء الجداول إذا لم تكن موجودة عند بدء التشغيل لأول مرة
 */
function initSystem() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ['مشتريات المول', 'المصروفات', 'طلبيات الفاكهه', 'الإيراد'];
  
  sheets.forEach(name => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      // إضافة العناوين بناءً على نوع الجدول
      if (name === 'مشتريات المول') sheet.appendRow(['التاريخ', 'المنتج', 'وحدة القياس', 'السعر', 'الكمية', 'الإجمالي']);
      if (name === 'المصروفات') sheet.appendRow(['التاريخ', 'بيان الصرف', 'المستفيد', 'المبلغ', 'ملاحظات']);
      if (name === 'طلبيات الفاكهه') sheet.appendRow(['التاريخ', 'الصنف', 'السعر', 'الكمية', 'الإجمالي', 'وحدة القياس']);
      if (name === 'الإيراد') sheet.appendRow(['التاريخ', 'الكاش', 'الفيزا', 'المجموع']);
      
      // تنسيق العنوان
      sheet.getRange(1, 1, 1, sheet.getLastColumn()).setFontWeight('bold').setBackground('#f3f3f3');
    }
  });
  
  return "تم تهيئة نظام هامبا جوس والجداول بنجاح!";
}

/**
 * دالة حفظ البيانات المستلمة من الواجهة الأمامية إلى الجداول المناسبة
 */
function saveToSheet(sheetName, data) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) return { success: false, message: "عذراً، الجدول غير موجود" };
    
    let row = [];
    if (sheetName === 'مشتريات المول') {
      row = [data.date, data.product, data.unit, data.price, data.qty, data.total];
    } else if (sheetName === 'المصروفات') {
      row = [data.date, data.desc, data.beneficiary, data.amount, data.notes];
    } else if (sheetName === 'طلبيات الفاكهه') {
      row = [data.date, data.item, data.price, data.qty, data.total, data.unit];
    } else if (sheetName === 'الإيراد') {
      row = [data.date, data.cash, data.visa, data.total];
    }
    
    sheet.appendRow(row);
    return { success: true, message: "تم تسجيل البيانات بنجاح في " + sheetName };
  } catch (e) {
    return { success: false, message: "فشل الحفظ: " + e.toString() };
  }
}

/**
 * جلب بيانات التقارير والإحصائيات لتاريخ معين
 */
function getReportData(targetDate) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const result = {
    reportTitle: "التقرير المالي اليومي",
    branchName: "هامبا جوس",
    date: targetDate,
    mall: 0,
    expenses: 0,
    fruit: 0,
    revenue: 0,
    net: 0,
    empty: true,
    details: {
      mallItems: [],
      expenseItems: [],
      fruitItems: []
    }
  };
  
  const fetchDataFromSheet = (sheetName, dateColIdx, valColIdx, nameColIdx) => {
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return { total: 0, items: [] };
    
    const data = sheet.getDataRange().getValues();
    let total = 0;
    let items = [];
    
    for (let i = 1; i < data.length; i++) {
      let rowDate = "";
      try {
        if (data[i][dateColIdx] instanceof Date) {
          rowDate = Utilities.formatDate(data[i][dateColIdx], Session.getScriptTimeZone(), "yyyy-MM-dd");
        } else {
          rowDate = new Date(data[i][dateColIdx]).toISOString().split('T')[0];
        }
      } catch(e) {
        continue;
      }
      
      if (rowDate === targetDate) {
        let val = parseFloat(data[i][valColIdx]) || 0;
        total += val;
        result.empty = false;
        items.push({
          name: data[i][nameColIdx],
          amount: val
        });
      }
    }
    return { total, items };
  };

  const mallRes = fetchDataFromSheet('مشتريات المول', 0, 5, 1);
  result.mall = mallRes.total;
  result.details.mallItems = mallRes.items;

  const expRes = fetchDataFromSheet('المصروفات', 0, 3, 1);
  result.expenses = expRes.total;
  result.details.expenseItems = expRes.items;

  const fruitRes = fetchDataFromSheet('طلبيات الفاكهه', 0, 4, 1);
  result.fruit = fruitRes.total;
  result.details.fruitItems = fruitRes.items;

  const revRes = fetchDataFromSheet('الإيراد', 0, 3, 1);
  result.revenue = revRes.total;
  
  result.net = result.revenue - (result.mall + result.expenses + result.fruit);
  
  return result;
}