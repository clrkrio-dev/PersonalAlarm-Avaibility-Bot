import { useEffect } from 'react'
import './App.css'
import { init } from './logic.js'

function ChatPanel({ channel, label, placeholder }) {
  return (
    <section data-page={channel} className="box wide">
      <h2 data-scramble>{label} Integration</h2>
      <p className="dim">SIMULATOR. Test messages here are never sent.</p>
      <label className="row"><input type="checkbox" id={channel + 'On'} /> Auto-reply enabled</label>
      <pre className="chat" id={channel + 'Chat'} aria-live="polite"></pre>
      <form className="row" data-chat={channel}>
        <select className="who" aria-label="Sender"></select>
        <input className="say" id={channel + 'In'} aria-label="Test message" placeholder={placeholder} />
        <button>SEND TEST</button>
      </form>
    </section>
  )
}

function SetupChecklist({ channel, title, items, link }) {
  return (
    <section data-page={channel} className="box">
      <h2 data-scramble>Setup Checklist</h2>
      {items.map((item, i) => (
        <label className="row" key={i}>
          <input type="checkbox" data-step={channel + i} /> {item}
        </label>
      ))}
      <p><a href={link.href} target="_blank" rel="noopener">{link.text}</a></p>
    </section>
  )
}

export default function App() {
  useEffect(() => { init(); }, []);

  return (
    <>
      <canvas id="bg" aria-hidden="true"></canvas>
      <div className="wrap">
        <header>
          <pre id="banner" aria-label="Alarm Bot"></pre>
          <div className="bar"><span data-scramble>PERSONAL ALARM &amp; AVAILABILITY BOT</span><span id="spin" aria-hidden="true"></span><span id="date"></span></div>
        </header>
        <nav aria-label="Main">
          <div className="row" style={{justifyContent:'space-between'}}><div id="path"></div><button id="stopAll" type="button">EMERGENCY STOP</button></div>
          <div id="tabs"></div>
        </nav>
        <main>
          <section data-page="home" className="box wide"><h2 data-scramble>Availability</h2>
            <canvas id="art" role="img" aria-label="Animated character art for your status"></canvas><pre id="face" aria-hidden="true"></pre><div id="statusTxt" aria-live="polite"></div>
            <div className="row" id="statuses" style={{justifyContent:'center'}}></div></section>
          <section data-page="home" className="box"><h2 data-scramble>Local Time</h2><pre id="clock"></pre><p id="next" className="dim"></p></section>

          <section data-page="alarms" className="box"><h2 data-scramble>Alarms</h2><ul id="alarms"></ul>
            <form id="add" className="row"><input id="aTime" type="time" required aria-label="Alarm time" defaultValue="07:00" /><input id="aName" placeholder="label" aria-label="Alarm label" size="10" style={{flex:'1'}} /><button>ADD</button></form></section>

          <section data-page="schedule" className="box wide"><h2 data-scramble>Weekly Schedule</h2>
            <div className="scroll"><div className="grid" id="week"></div></div>
            <p className="dim">Tap a cell: .. unset &gt; ## free &gt; xx busy. Hours are 07 to 20.</p></section>

          <section data-page="home" className="box"><h2 data-scramble>Bot Console</h2><pre id="log" aria-live="polite"></pre>
            <form id="con" className="row"><label htmlFor="cmd">$</label><input id="cmd" autoComplete="off" placeholder="help" /><button>RUN</button></form></section>

          <section data-page="automation" className="box"><h2 data-scramble>Availability Automation</h2>
            <label className="row"><input type="checkbox" id="autoWeek" /> Follow my weekly schedule</label>
            <label className="row"><input type="checkbox" id="autoQuiet" /> Sleep hours set me SLEEPING</label>
            <div className="row">from <input type="time" id="qFrom" aria-label="Quiet from" /> to <input type="time" id="qTo" aria-label="Quiet to" /></div>
            <p className="dim" id="autoNote"></p></section>

          <section data-page="automation" className="box wide"><h2 data-scramble>Auto-Reply Templates</h2><div className="stack" id="tpl"></div></section>

          <ChatPanel channel="messenger" label="Messenger" placeholder="type as a sender: are you free?" />
          <ChatPanel channel="instagram" label="Instagram" placeholder="type as a sender: are you free?" />

          <section data-page="assistant" className="box wide"><h2 data-scramble>Smart Assistant</h2>
            <p className="dim">Rule-based. It matches keywords and is not an AI model.</p>
            <pre className="chat" id="asChat" aria-live="polite"></pre>
            <form className="row" id="asForm"><input className="say" id="asIn" aria-label="Ask the assistant" placeholder="wake me at 6:30" /><button>ASK</button></form></section>

          <section data-page="config" className="box"><h2 data-scramble>Appearance</h2><div className="stack">
            <label className="row">Theme <select id="cTheme"><option value="auto">auto</option><option value="dark">dark</option><option value="light">light</option></select></label>
            <label className="row">Accent <select id="cAccent"><option value="teal">teal</option><option value="amber">amber</option><option value="green">green</option><option value="cyan">cyan</option><option value="magenta">magenta</option></select></label>
            <label className="row">Text size <select id="cZoom"><option value="0.9">small</option><option value="1">normal</option><option value="1.15">large</option></select></label>
            <label className="row"><input type="checkbox" id="cAnim" /> Letter animation</label>
            <label className="row"><input type="checkbox" id="cBg" /> Background animation</label></div></section>

          <section data-page="config" className="box"><h2 data-scramble>Preferences</h2><div className="stack">
            <label className="row">Username <input id="cUser" maxLength="16" /></label>
            <label className="row"><input type="checkbox" id="c12" /> 12-hour clock</label>
            <label className="row"><input type="checkbox" id="cSound" /> Alarm sound</label>
            <label className="row">Snooze <select id="cSnooze"><option>3</option><option>5</option><option>10</option><option>15</option></select> min</label>
            <div><button id="reset" type="button">RESET ALL DATA</button></div></div></section>

          <section data-page="home" className="box"><h2 data-scramble>Status Timer</h2><label className="row">Expires after <select id="exp"><option value="0">never</option><option value="15">15 min</option><option value="30">30 min</option><option value="60">1 hour</option><option value="120">2 hours</option><option value="480">8 hours</option></select></label>
            <label className="row"><input type="checkbox" id="back" /> Return to Available when it expires</label>
            <label className="row"><input type="checkbox" id="override" /> Manual override (pause automation)</label><p id="expNote" className="dim"></p></section>

          <section data-page="alarms" className="box"><h2 data-scramble>Phone Notification</h2><p><button type="button" id="perm">ENABLE NOTIFICATIONS</button> <button type="button" id="testN">TEST</button></p><p id="permNote" className="dim">Needs the deployed version over HTTPS. The page must stay open.</p></section>

          <section data-page="automation" className="box"><h2 data-scramble>Contacts And Groups</h2><ul id="people"></ul><form className="row" id="pForm"><input id="pName" aria-label="Contact name" placeholder="name" required size="8" /><input id="pGroup" aria-label="Group" placeholder="group" required size="8" /><input id="pId" aria-label="Sender ID" placeholder="sender ID (optional)" size="14" /><button>ADD</button></form>
            <p>Auto-reply to:</p><div className="row" id="groups"></div><label className="row"><input type="checkbox" id="everyone" /> Everyone, including unknown senders</label></section>

          <section data-page="assistant" className="box"><h2 data-scramble>School Schedule</h2><ul id="classes"></ul><form id="clForm" className="stack"><div className="row days" id="clDays"></div><div className="row"><input type="time" id="clFrom" defaultValue="07:30" required aria-label="From" />to<input type="time" id="clTo" defaultValue="16:00" required aria-label="To" /><button>ADD</button></div></form></section>

          <section data-page="assistant" className="box"><h2 data-scramble>Sleep And Focus</h2><label className="row"><input type="checkbox" id="slOn" /> Sleep reminder</label><label className="row">Bedtime <input type="time" id="bed" /></label><p className="dim">Reminds you 30 minutes before.</p>
            <p className="row"><select id="fMin" aria-label="Focus minutes"><option>25</option><option>50</option><option>90</option></select> min <button type="button" id="focusGo">START FOCUS</button></p></section>

          <section data-page="assistant" className="box"><h2 data-scramble>Today Summary</h2><pre id="sum"></pre></section>

          <section data-page="config" className="box"><h2 data-scramble>Bot Server</h2><div className="stack"><label>Server URL <input id="srv" placeholder="https://your-server.example" /></label><label>Admin key <input id="key" type="password" autoComplete="off" /></label><button type="button" id="sync">SYNC NOW</button></div><p id="syncNote" className="dim">Works from your deployed copy, not the claude.ai preview. The key stays in this browser.</p></section>

          <SetupChecklist channel="messenger" title="Messenger" items={["Create a Meta developer app","Connect an eligible Facebook Page","Configure Messenger permissions","Handle messages and send permitted replies"]} link={{href:"https://developers.facebook.com/apps", text:"Open Meta developer apps"}} />
          <section data-page="messenger" className="box wide"><h2 data-scramble>Messenger Api Config</h2>
            <form className="stack" data-api="messenger"><label>App ID <input id="app_id" autoComplete="off" spellCheck="false" /></label><label>App secret <input id="app_secret" type="password" autoComplete="off" spellCheck="false" /></label><label>Page ID <input id="page_id" autoComplete="off" spellCheck="false" /></label><label>Page access token <input id="page_token" type="password" autoComplete="off" spellCheck="false" /></label><label>Webhook verify token (you choose it) <input id="verify_token" type="password" autoComplete="off" spellCheck="false" /></label><label>Graph API version, like vNN.0 <input id="graph_version" autoComplete="off" spellCheck="false" /></label><button>SAVE TO SERVER</button></form>
            <div className="row"><button type="button" data-act="permissions/messenger">CHECK PERMISSIONS</button><button type="button" data-act="test/messenger">TEST CONNECTION</button><button type="button" data-act="subscribe">SUBSCRIBE PAGE</button><button type="button" data-act="events">INCOMING LOG</button></div>
            <pre className="chat out" aria-live="polite">Set the server URL and admin key in ./config first.</pre></section>

          <SetupChecklist channel="instagram" title="Instagram" items={["Connect an Instagram Professional account","Configure Instagram messaging in the app","Handle incoming messages","Send permitted automated responses"]} link={{href:"https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/messaging-api", text:"Open Instagram messaging docs"}} />
          <section data-page="instagram" className="box wide"><h2 data-scramble>Instagram Api Config</h2>
            <form className="stack" data-api="instagram"><label>Instagram account ID <input id="ig_id" autoComplete="off" spellCheck="false" /></label><p className="dim">Uses the app, Page token and webhook saved on ./messenger.</p><button>SAVE TO SERVER</button></form>
            <div className="row"><button type="button" data-act="permissions/instagram">CHECK PERMISSIONS</button><button type="button" data-act="test/instagram">TEST CONNECTION</button><button type="button" data-act="events">INCOMING LOG</button></div>
            <pre className="chat out" aria-live="polite">Set the server URL and admin key in ./config first.</pre></section>

          <section data-page="config" className="box wide"><h2 data-scramble>Recommendations</h2>
            <p>Use this dashboard only for your own availability and your own connected accounts.</p>
            <p>Use a private browser profile and keep the admin key private.</p>
            <p>Only auto-reply to people who have clearly agreed to receive messages.</p>
            <p>Meta permissions and reviews control what a live app can do. Do not use this project to spam, impersonate, scrape, or evade platform limits.</p></section>

          <section data-page="home" className="box" id="ghCard"><h2 data-scramble>Github Contributions</h2>
            <form className="row" id="ghForm"><label htmlFor="ghUser">username</label><input id="ghUser" autoComplete="off" spellCheck="false" placeholder="octocat" size="14" /><button>LOAD</button></form>
            <div className="scroll" id="ghScroll"><pre id="ghGraph" aria-label="GitHub contributions graph" aria-live="polite"></pre></div>
            <p id="ghNote" className="dim"></p></section>

          <section data-page="automation" className="box wide"><h2 data-scramble>Keyword Replies Api</h2>
            <p className="dim">A message containing a keyword gets this reply instead of your status (server only).</p>
            <ul id="rules"></ul><form id="ruleForm" className="stack"><div className="row"><input id="rKey" aria-label="Keyword" placeholder="keyword" required size="10" /><input id="rReply" aria-label="Reply" placeholder="reply" required size="20" style={{flex:'1'}} /></div>
            <div className="row"><select id="rCh" aria-label="Channel"><option value="both">both</option><option value="messenger">messenger</option><option value="instagram">instagram</option></select><button>ADD RULE</button><button type="button" id="rLoad">REFRESH</button></div></form><p className="dim" id="rNote" aria-live="polite">Rules are stored on your server.</p></section>

          <section data-page="automation" className="box"><h2 data-scramble>Send Reply Api</h2>
            <p className="dim">Send a message now (works within 24 hours of their last message).</p>
            <form id="sendForm" className="stack"><div className="row"><select id="mCh" aria-label="Channel"><option value="messenger">messenger</option><option value="instagram">instagram</option></select><input id="mTo" aria-label="Recipient sender ID" placeholder="sender ID" required size="14" style={{flex:'1'}} /></div>
            <div className="row"><input id="mText" aria-label="Message" placeholder="message" required style={{flex:'1'}} /><button>SEND</button></div></form><p className="dim" id="mNote" aria-live="polite"></p></section>
        </main>
        <div className="dim">Alarms ring only while this page is open. Data is saved in this browser.</div>
      </div>

      <div id="ring" hidden>
        <pre id="ringArt">+==================+\n|  !!! ALARM !!!   |\n|    WAKE  UP      |\n+==================+</pre>
        <div id="ringName"></div>
        <div className="row"><button id="stop">STOP</button><button id="snooze">SNOOZE</button></div>
      </div>
    </>
  )
}
