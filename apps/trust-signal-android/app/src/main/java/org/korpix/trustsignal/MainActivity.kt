package org.korpix.trustsignal
import android.app.Activity
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.content.Intent
import android.graphics.*
import android.net.Uri
import android.provider.Settings
import android.view.*
import android.widget.*
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

class MainActivity : Activity() {
 private val handler=Handler(Looper.getMainLooper())
 private var lamp: View?=null
 private var generation=0
 private val wm by lazy { getSystemService(WINDOW_SERVICE) as WindowManager }
 private fun dp(n:Int)=(n*resources.displayMetrics.density).toInt()
 override fun onCreate(savedInstanceState:Bundle?){
  super.onCreate(savedInstanceState)
  val layout=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(20),dp(40),dp(20),dp(20)) }
  val title=TextView(this).apply { text="KORPIX Trust Signal"; textSize=24f }
  val input=EditText(this).apply { hint="광고 문구 또는 URL"; setText(intent.getStringExtra(Intent.EXTRA_TEXT)?.take(8000)?:"") }
  val status=TextView(this).apply { text="광고 내용을 서버로 전송합니다. 분석 결과 저장은 요청하지 않습니다." }
  val permission=Button(this).apply { text="다른 앱 위 표시 권한"; setOnClickListener { startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+packageName))) } }
  val scan=Button(this).apply { text="동의 및 검사" }
  scan.setOnClickListener {
   val content=input.text.toString().trim()
   if(content.isEmpty()||content.length>8000){status.text="1~8000자를 입력하세요.";return@setOnClickListener}
   val id=++generation; hide(); scan.isEnabled=false; status.text="검사 중"
   Thread {
    var yellow=false
    try {
     val c=URL("https://korpix-core.userface76.workers.dev/api/v1/trust-signal").openConnection() as HttpsURLConnection
     try { c.requestMethod="POST"; c.connectTimeout=4000;c.readTimeout=4000;c.instanceFollowRedirects=false;c.doOutput=true;c.setRequestProperty("Content-Type","application/json")
      val type=if(content.startsWith("https://")||content.startsWith("http://")) "url" else "text"
      c.outputStream.use { it.write(JSONObject().put("type",type).put("content",content).put("save_assessment",false).toString().toByteArray(Charsets.UTF_8)) }
      if(c.responseCode==200){val j=JSONObject(c.inputStream.bufferedReader().use{it.readText()});yellow=SignalPolicy.isYellow(j.optString("signal"),j.opt("certified")==false)}
     } finally { c.disconnect() }
    } catch(_:Exception){}
    handler.post { if(id==generation&&!isDestroyed){scan.isEnabled=true;status.text=if(yellow)"주의 · 추가 확인 필요" else "미검사 · 검증 정보 부족"; if(!show(yellow))status.append(" · 표시 권한 필요 또는 표시 실패") } }
   }.start()
  }
  val stop=Button(this).apply { text="신호등 숨기기";setOnClickListener{hide()} }
  listOf(title,input,status,permission,scan,stop).forEach{layout.addView(it)}
  setContentView(ScrollView(this).apply{addView(layout)})
 }
 private fun hide(){lamp?.let{try{wm.removeView(it)}catch(_:Exception){}};lamp=null}
 private fun show(yellow:Boolean):Boolean {
  hide();if(!Settings.canDrawOverlays(this))return false
  val view=object:View(this){val paint=Paint(3);override fun onDraw(c:Canvas){paint.color=Color.rgb(23,29,36);c.drawRoundRect(0f,0f,width.toFloat(),height.toFloat(),dp(6).toFloat(),dp(6).toFloat(),paint);for(i in 0..2){paint.color=if(i==(if(yellow)1 else 2))if(yellow)0xFFFACC15.toInt() else Color.WHITE else 0xFF414955.toInt();c.drawCircle(width/2f,height*(i+0.5f)/3,dp(7).toFloat(),paint)}}}
  view.contentDescription=if(yellow)"주의" else "미검사"
  val params=WindowManager.LayoutParams(dp(24),dp(56),WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,PixelFormat.TRANSLUCENT).apply{gravity=Gravity.TOP or Gravity.RIGHT;x=dp(8);y=dp(8)}
  return try{wm.addView(view,params);lamp=view;handler.postDelayed({if(lamp===view)hide()},5000);true}catch(_:Exception){false}
 }
 override fun onDestroy(){generation++;hide();handler.removeCallbacksAndMessages(null);super.onDestroy()}
}