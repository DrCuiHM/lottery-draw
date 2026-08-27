const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const SETTING_FILE = './setting.json';
const HISTORY_FILE = './history.json';
const ADMIN_PASSWORD = "888888"; //改成你的管理员密码

//初始化配置：
// userList：全部参与人员，上限100
// preList：预设中奖名单，数组，顺序就是出场顺序
// preIndex：记录当前抽到第几个预设人员
if(!fs.existsSync(SETTING_FILE)){
  fs.writeFileSync(SETTING_FILE, JSON.stringify({
    mode:"random", // random真实随机 / preSet顺序预设模式
    userList:[],
    preList:[],
    preIndex:0
  },null,2))
}
if(!fs.existsSync(HISTORY_FILE)){
  fs.writeFileSync(HISTORY_FILE, JSON.stringify([],null,2))
}

//管理员登录
app.post('/api/login',(req,res)=>{
  const {pwd} = req.body;
  if(pwd === ADMIN_PASSWORD){
    return res.json({ok:true})
  }else{
    return res.json({ok:false,msg:"密码错误"})
  }
})

//读取全部设置
app.get('/api/getSetting',(req,res)=>{
  const data = JSON.parse(fs.readFileSync(SETTING_FILE,"utf-8"))
  res.json(data)
})

//保存后台配置
app.post('/api/saveSetting',(req,res)=>{
  let {mode,userList,preList} = req.body;
  //人数上限100
  if(Array.isArray(userList)){
    userList = userList.slice(0,100);
  }
  const old = JSON.parse(fs.readFileSync(SETTING_FILE,"utf-8"));
  fs.writeFileSync(SETTING_FILE,JSON.stringify({
    mode,
    userList,
    preList,
    preIndex:0 //保存配置重置预设指针，重新从头抽预设名单
  },null,2))
  res.json({ok:true})
})

//执行一次抽奖，点击停止调用这个接口
app.post('/api/drawOne',(req,res)=>{
  const setting = JSON.parse(fs.readFileSync(SETTING_FILE,"utf-8"));
  let winner = "";

  if(setting.mode === "preSet"){
    //顺序预设模式，按顺序取preList，取完返回空
    if(setting.preIndex < setting.preList.length){
      winner = setting.preList[setting.preIndex];
      setting.preIndex +=1;
      //更新指针
      fs.writeFileSync(SETTING_FILE,JSON.stringify(setting,null,2));
    }else{
      return res.json({winner:"",finish:true,msg:"预设中奖名单已经全部抽完"});
    }
  }else{
    //真实随机模式
    if(setting.userList.length ===0){
      return res.json({winner:"",msg:"没有参与人员"});
    }
    const idx = Math.floor(Math.random() * setting.userList.length);
    winner = setting.userList[idx];
  }

  //写入历史
  const history = JSON.parse(fs.readFileSync(HISTORY_FILE,"utf-8"))
  history.push({
    winner:winner,
    mode:setting.mode,
    time:new Date().toLocaleString()
  })
  fs.writeFileSync(HISTORY_FILE,JSON.stringify(history,null,2))
  res.json({winner,finish:false})
})

//重置预设指针，重新开始一轮预设抽奖
app.post('/api/resetPreIndex',(req,res)=>{
  const s = JSON.parse(fs.readFileSync(SETTING_FILE,"utf-8"));
  s.preIndex = 0;
  fs.writeFileSync(SETTING_FILE,JSON.stringify(s,null,2));
  res.json({ok:true})
})

//获取历史
app.get('/api/history',(req,res)=>{
  const history = JSON.parse(fs.readFileSync(HISTORY_FILE,"utf-8"))
  res.json(history)
})

const PORT = process.env.PORT || 3000;
app.listen(PORT,()=>{
  console.log("服务启动，端口："+PORT)
})
