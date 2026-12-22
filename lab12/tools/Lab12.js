// Lab 12 | Cisco Packet Tracer > New PT Script Module > Script Engine
// On Demand. Start, then Debug: lab(100,15) or lab(100,15,41,true)
// Third argument is XX. Fourth is true if each count already includes its LAN gateway.
// Open your own Lab12-base.pkt before each run. No browser API or Internet used.
function design(left,right,xx,includesGW){
    if(typeof xx==="undefined") xx=41;
    function check(v,min,max,label){
        if(typeof v!=="number" || !(v>=min && v<=max) || Math.floor(v)!==v)
            throw Error(label+" must be an integer from "+min+" to "+max);
    }
    check(left,includesGW?2:1,254,"PC0"); check(right,includesGW?2:1,254,"PC1");
    check(xx,0,255,"XX");
    var prefix="200.200."+xx+".", sub={}, order=[], next=0;
    function item(key,need,priority){
        var size=4,bits=30;
        while(size-2<need){size*=2;bits--;}
        var segment={key:key,need:need,priority:priority,size:size,bits:bits,mask:"255.255.255."+(256-size)};
        sub[key]=segment;order.push(segment);
    }
    item("L",left+(includesGW?0:1),0);
    item("R",right+(includesGW?0:1),1);
    item("S",4,2); item("A",2,3); item("B",2,4); item("C",2,5);
    order.sort(function(a,b){return b.size-a.size || a.priority-b.priority;});
    for(var i=0;i<order.length;i++){
        var s=order[i]; s.start=next;s.last=next+s.size-1;
        s.net=prefix+next;s.first=prefix+(next+1);s.broadcast=prefix+s.last;
        next+=s.size;
    }
    if(next>256) throw Error("OVERFLOW "+next+" / 256");
    function at(key,n){return prefix+(sub[key].start+n);}
    var terminals=[],routers=[[],[],[]];
    function device(name,old,key,n){
        terminals.push({name:name,old:"200.200.15."+old,addr:at(key,n),mask:sub[key].mask,gw:at(key,1)});
    }
    device("PC0",2,"L",2);device("PC1",130,"R",2);
    device("WWW",162,"S",2);device("MAIL",163,"S",3);device("DNS",164,"S",4);
    function port(id,which,old,key,n,dce){
        routers[id].push({port:["GigabitEthernet0/0","Serial0/0/0","Serial0/0/1"][which],
          old:"200.200.15."+old,addr:at(key,n),mask:sub[key].mask,dce:!!dce,key:key});
    }
    port(0,0,1,"L",1);port(0,1,169,"A",1,true);port(0,2,178,"C",2);
    port(1,0,161,"S",1);port(1,1,170,"A",2);port(1,2,173,"B",1,true);
    port(2,0,129,"R",1);port(2,1,174,"B",2);port(2,2,177,"C",1,true);
    return {xx:xx,left:left,right:right,includesGW:!!includesGW,sub:sub,order:order,prefix:prefix,
        routers:routers,hosts:terminals,used:next,network:"network "+prefix+"0 0.0.0.255 area 0",
        out:"Lab12_"+xx+"_L"+left+"_R"+right+(includesGW?"_inclGW":"")};
}
function logLab(s){if(typeof dprint!=="undefined")dprint(String(s));}
function noticeLab(app,msg,detail,icon){
    logLab(msg+" "+detail);
    try{app.showMessageBox("Lab 12",msg,detail,icon,1024,1024,1024);}catch(e){}
}
function requireLab(test,what){if(!test)throw Error(what);}
function ipv4Lab(v){
    var t=String(v);
    if(/^-?\d+$/.test(t)){
        var n=Number(t)>>>0;
        return [n>>>24,(n>>>16)&255,(n>>>8)&255,n&255].join(".");
    }
    return t;
}
function iosLab(d,cmd,mode){
    var reply=d.enterCommand(cmd,mode), status="",answer="";
    if(reply!==undefined && reply!==null){
        status=(reply.first!==undefined?reply.first:reply[0]);
        answer=String(reply.second!==undefined?reply.second:(typeof reply==="string"?reply:reply[1]));
        if((Number(status)>0 && Number(status)<=4) || /eError|% *(Invalid input|Incomplete command|Ambiguous command|Error|.*overlaps)/i.test(String(status)+" "+answer))
            throw Error(d.getName()+" CLI: "+cmd);
    }
    return answer;
}
// Identify exactly the original five hosts and three routers by their addresses.
// Display names may be localized. No passwords, keys or mail contents are read.
function locateLab(net,p){
    var ports={},routers=[],hosts=[],i,j,d,port,addr;
    requireLab(net.getDeviceCount()===11,"Expected 11 devices. Open Lab12-base.pkt");
    for(i=0;i<net.getDeviceCount();i++){
        d=net.getDeviceAt(i);
        for(j=0;j<d.getPortCount();j++){
            try{
                port=d.getPortAt(j); addr=ipv4Lab(port.getIpAddress());
            }catch(ignore){continue;}
            if(addr.indexOf("200.200.15.")===0){
                requireLab(!ports[addr],"Duplicate IP "+addr);
                ports[addr]={dev:d,port:port};
            }
        }
    }
    function entry(ip){requireLab(ports[ip],"Base address not found: "+ip+" (wait for boot or check Get Network)");return ports[ip];}
    for(i=0;i<3;i++){
        var r=p.routers[i], box=entry(r[0].old).dev, faces=[];
        requireLab(!box.isBooting(),"R"+i+" still booting");
        for(j=0;j<3;j++){
            var b=entry(r[j].old);
            requireLab(box.getName()===b.dev.getName(),"R"+i+" cabling differs");
            faces.push(b.port);
        }
        // Discover the actual OSPF process. Fall back to this lab's process 1.
        var cfg=iosLab(box,"show running-config","enable");
        var match=/(?:^|[\r\n])\s*router ospf (\d+)\s*(?:[\r\n]|$)/i.exec(cfg);
        var pid=match?match[1]:"1", old=[],m;
        var re=/network +200\.200\.15\.\d+ +[0-9.]+ +area +(?:0\.0\.0\.0|0)\b/ig;
        while((m=re.exec(cfg))!==null)old.push(m[0]);
        routers.push({dev:box,ports:faces,pid:pid,old:old});
    }
    for(i=0;i<5;i++){
        var rec=entry(p.hosts[i].old);
        var h={dev:rec.dev,port:rec.port,ip:rec.dev.getProcess("HostIp")};
        h.ip.getDefaultGateway();
        if(i<2){
            h.dns=rec.dev.getProcess("DnsClient");h.dns.getServerIp();
            h.mail=rec.dev.getProcess("EmailClient").getEmailUser();
            h.mail.getSmtpServer();h.mail.getPop3Server();
        }
        hosts.push(h);
    }
    var dns=hosts[4].dev.getProcess("DnsServer");
    dns.getSizeOfNameServerDb();
    return {routers:routers,hosts:hosts,dns:dns};
}
function updateLab(model,p){
    var i,j,h,t,r,a,mail=p.hosts[3].addr,ns=p.hosts[4].addr,web=p.hosts[2].addr;
    function verify(port,want){
        requireLab(ipv4Lab(port.getIpAddress())===want.addr && ipv4Lab(port.getSubnetMask())===want.mask,"IP/mask check: "+want.addr);
    }
    for(i=0;i<3;i++){
        r=model.routers[i];
        logLab("R"+i+" | OSPF "+r.pid);
        // When reusing XX=15 a new subnet may overlap another old interface.
        if(p.xx===15){
            for(j=0;j<3;j++){
                iosLab(r.dev,"interface "+r.ports[j].getName(),"global");
                iosLab(r.dev,"no ip address","");iosLab(r.dev,"exit","");
            }
        }
        for(j=0;j<3;j++){
            a=p.routers[i][j];
            r.ports[j].setIpSubnetMask(a.addr,a.mask);
            verify(r.ports[j],a);
        }
        iosLab(r.dev,"router ospf "+r.pid,"global");
        for(j=0;j<r.old.length;j++){
            if(r.old[j]!==p.network)iosLab(r.dev,"no "+r.old[j],"");
        }
        iosLab(r.dev,p.network,"");
        iosLab(r.dev,"end","");
        var check=iosLab(r.dev,"show running-config","enable");
        if(/router ospf \d+/i.test(check))requireLab(check.indexOf(p.network)>=0,"Check OSPF network on R"+i);
        iosLab(r.dev,"write memory","enable");
    }
    for(i=0;i<5;i++){
        t=p.hosts[i];h=model.hosts[i];
        h.port.setIpSubnetMask(t.addr,t.mask);h.ip.setDefaultGateway(t.gw);
        verify(h.port,t);
        requireLab(ipv4Lab(h.ip.getDefaultGateway())===t.gw,t.name+" gateway");
        if(i<2){
            h.dns.setServerIp(ns);
            h.mail.setSmtpServer(mail);h.mail.setPop3Server(mail);
            requireLab(ipv4Lab(h.dns.getServerIp())===ns,t.name+" DNS");
            requireLab(String(h.mail.getSmtpServer())===mail && String(h.mail.getPop3Server())===mail,t.name+" mail");
        }else{
            var client=h.dev.getProcess("DnsClient");
            if(client && ipv4Lab(client.getServerIp())===p.hosts[4].old)client.setServerIp(ns);
        }
    }
    var domain="www.lab12.example",dns=model.dns,oldWeb=p.hosts[2].old;
    if(web!==oldWeb){
        var removed=dns.removeARecordFromNameServerDb(domain,oldWeb);
        var added=dns.addARecordToNameServerDb(domain,web);
        requireLab(added || ipv4Lab(dns.getIpAddOfDomain(domain))===web,"DNS A record failed");
        if(!removed)logLab("Please check the old DNS A record in Services > DNS");
    }
}
var pendingLab=null;
function savedLab(src,args){
    var job=pendingLab;
    if(!job)return;
    pendingLab=null;
    try{job.app.unregisterEvent("fileSaveDone",null,savedLab);}catch(ignored){}
    var ok=args && (args.success===true||args.success===1);
    noticeLab(job.app,ok?"PKT saved. Test from PC0.":"Check File > Save As and verify the new file.",
        job.path+"\nPC0: ping "+job.target+"\nPC0: tracert "+job.target,ok?1:2);
}
function lab(left,right,xx,includesGW){
    var app=null,touched=false;
    try{
        var p=design(left,right,xx,includesGW);
        app=ipc.appWindow();
        requireLab(!pendingLab,"Save already in progress");
        var path=String(app.getActiveFile().getSavedFilename()).replace(/\\/g,"/");
        requireLab(/(^|\/)Lab12-base\.pkt$/i.test(path),"Open your own Lab12-base.pkt first");
        var folder=path.substring(0,path.lastIndexOf("/")+1);
        if(!folder){
            folder=String(app.getDefaultFileSaveLocation()).replace(/\\/g,"/").replace(/\/+$/,"");
            requireLab(folder && folder!=="undefined","Save the base in a writable folder first");folder+="/";
        }
        var out=folder+p.out+"_"+new Date().getTime()+".pkt";
        var model=locateLab(ipc.network(),p);
        logLab("Checked template. Target: "+out);
        touched=true;updateLab(model,p);
        pendingLab={app:app,path:out,target:p.hosts[1].addr};
        app.registerEvent("fileSaveDone",null,savedLab);
        app.fileSaveAsAsync(out);
        return "Save requested: "+out;
    }catch(e){
        if(touched)pendingLab=null;
        var info=touched?"Do not save the base. Close without saving and reopen Lab12-base.pkt.":"No changes. Check input, template, boot and module permissions.";
        noticeLab(app,"Lab 12 stopped: "+String(e),info,2);
        return String(e);
    }
}
function main(){logLab("Open Lab12-base.pkt. Debug > lab(100,15)");}
function cleanUp(){
    if(pendingLab){try{pendingLab.app.unregisterEvent("fileSaveDone",null,savedLab);}catch(e){}}
    pendingLab=null;
}
// Optional. Import Lab12.html as a Custom Interface to use the button inside PT.
var labWindow=null;
function panel(){
    if(!labWindow)labWindow=webViewManager.createWebView("Lab 12","this-sm:Lab12.html",960,730);
    labWindow.show();
}
