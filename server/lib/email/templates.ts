export function videoRequestEmailEN(
  candidateName: string,
  jobTitle: string,
  companyName: string,
  videoUrl: string,
): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
    <h1 style="color: white; margin: 0;">${companyName}</h1>
  </div>
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
    <h2 style="color: #1f2937;">Congratulations, ${candidateName}!</h2>
    <p style="color: #4b5563; line-height: 1.6;">
      We are pleased to inform you that you have been shortlisted for the position of
      <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.
    </p>
    <p style="color: #4b5563; line-height: 1.6;">
      As the next step, we'd like to invite you to record a brief video introduction (1-2 minutes).
      This helps our team get to know you better beyond your CV.
    </p>
    <h3 style="color: #1f2937;">What to cover in your video:</h3>
    <ul style="color: #4b5563; line-height: 1.8;">
      <li>Brief introduction about yourself</li>
      <li>Why you're interested in this role</li>
      <li>One or two key achievements relevant to the position</li>
    </ul>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${videoUrl}" style="background: #667eea; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        Record Your Video
      </a>
    </div>
    <p style="color: #9ca3af; font-size: 14px;">
      This link will expire in 7 days. If you have any questions, please reply to this email.
    </p>
  </div>
</body>
</html>`;
}

export function videoRequestEmailAR(
  candidateName: string,
  jobTitle: string,
  companyName: string,
  videoUrl: string,
): string {
  return `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="UTF-8"></head>
<body style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; direction: rtl;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
    <h1 style="color: white; margin: 0;">${companyName}</h1>
  </div>
  <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
    <h2 style="color: #1f2937;">تهانينا، ${candidateName}!</h2>
    <p style="color: #4b5563; line-height: 1.8;">
      يسعدنا إبلاغك بأنك قد تم ترشيحك في القائمة المختصرة لوظيفة
      <strong>${jobTitle}</strong> في <strong>${companyName}</strong>.
    </p>
    <p style="color: #4b5563; line-height: 1.8;">
      كخطوة تالية، نود دعوتك لتسجيل فيديو تعريفي قصير (١-٢ دقيقة).
      هذا يساعد فريقنا في التعرف عليك بشكل أفضل.
    </p>
    <h3 style="color: #1f2937;">ما يجب تغطيته في الفيديو:</h3>
    <ul style="color: #4b5563; line-height: 2;">
      <li>تعريف موجز عن نفسك</li>
      <li>لماذا أنت مهتم بهذا الدور</li>
      <li>إنجاز أو اثنين ذات صلة بالوظيفة</li>
    </ul>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${videoUrl}" style="background: #667eea; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
        سجّل الفيديو الخاص بك
      </a>
    </div>
    <p style="color: #9ca3af; font-size: 14px;">
      ستنتهي صلاحية هذا الرابط خلال ٧ أيام. إذا كان لديك أي أسئلة، يرجى الرد على هذا البريد.
    </p>
  </div>
</body>
</html>`;
}
