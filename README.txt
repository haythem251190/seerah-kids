نسخة الويب من تطبيق «سيرة الرسول ﷺ للأطفال»
=============================================

الرفع على GitHub Pages في مستودع seerah-kids:

1. فك ضغط الملف ده في جذر المستودع (index.html لازم يكون في الجذر، مش جوه فولدر).
2. Settings → Pages → Source: Deploy from a branch → Branch: main / (root) → Save.
3. استنى دقيقة، وبعدها التطبيق هيبقى على:
   https://haythem251190.github.io/seerah-kids/

ملاحظات:
- كل المسارات relative، فالتطبيق بيشتغل تحت أي subpath.
- ملف .nojekyll موجود عشان الصفحات تتحمل من غير معالجة Jekyll.
- الحلقات بتتفرّج من روابط الـRelease kids-v1 مباشرة (مش محزومة جوه الموقع)،
  والكتالوج بيتقرأ من https://raw.githubusercontent.com/haythem251190/seerah/main/catalog.json
- لوحة الأدمن: ٧ دوسات على شعار «سيرة الرسول ﷺ» في الرئيسية (أو دوسة مطوّلة) ← باسورد ٧٧٧٧.
- في الويب مفيش تنزيل أوفلاين (جيت هَب مش بيبعت CORS headers على ملفات الـRelease)،
  ولا شاشة تحديث APK.
