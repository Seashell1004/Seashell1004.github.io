(() => {
const dictionaries = {
  "en": {
    "主题": "Theme",
    "浅色": "Light",
    "黑夜": "Dark",
    "复古 CRT": "Retro CRT",
    "动画、视觉与交互设计": "Animation, Visual & Interaction Design",
    "正在准备地图…": "Preparing the globe…",
    "广州": "Guangzhou",
    "浏览作品": "View work",
    "双击地球探索": "Double-tap to explore",
    "正在读取世界地图": "Loading world map",
    "重新加载": "Retry",
    "重新定位": "Recenter",
    "选择坐标": "Location",
    "地点": "City",
    "上海": "Shanghai",
    "北京": "Beijing",
    "东京": "Tokyo",
    "纬度": "Latitude",
    "经度": "Longitude",
    "定位": "Go",
    "退出探索": "Exit exploration",
    "拖动探索地图": "Drag to explore",
    "地图加载失败": "Map unavailable",
    "请重新加载": "Please reload",
    "所选位置": "Custom location",
    "框架调整": "Layout",
    "介绍窗口": "Profile window",
    "横向位置（%）": "Horizontal position (%)",
    "纵向位置（%）": "Vertical position (%)",
    "顶部栏": "Header",
    "最小高度（px）": "Minimum height (px)",
    "左右边距（%）": "Side margins (%)",
    "上下内边距（px）": "Vertical padding (px)",
    "元素间距（px）": "Gap (px)",
    "统一毛玻璃": "Frosted glass",
    "启用毛玻璃": "Enable blur",
    "模糊强度（px）": "Blur radius (px)",
    "背景不透明度（%）": "Background opacity (%)",
    "CRT 屏幕": "CRT screen",
    "凸面屏幕效果": "Curved screen",
    "屏幕曲率": "Curvature",
    "描边内缩（px）": "Border inset (px)",
    "描边粗细（px）": "Border weight (px)",
    "描边透明度（%）": "Border opacity (%)",
    "边缘暗角": "Vignette",
    "CRT 准星": "CRT cursor",
    "准星尺寸（px）": "Cursor size (px)",
    "中心圆环线宽（px）": "Ring weight (px)",
    "准星透明度（%）": "Cursor opacity (%)",
    "水平线长度": "Horizontal length",
    "垂直线长度": "Vertical length",
    "水平线宽": "Horizontal weight",
    "垂直线宽": "Vertical weight",
    "中心间隙": "Center gap",
    "准星辉光（px）": "Glow (px)",
    "恢复默认框架": "Reset layout",
    "图像设计": "Images",
    "介绍照片": "Profile photo",
    "恢复默认照片": "Reset photo",
    "上传 Logo": "Upload logo",
    "方形尺寸（px）": "Square size (px)",
    "图片显示": "Image fit",
    "完整显示": "Contain",
    "填满方形": "Cover",
    "恢复默认 Logo": "Reset logo",
    "画廊封面滤镜": "Gallery filters",
    "跟随主题色调": "Match theme",
    "主题滤镜强度": "Theme strength",
    "亮度": "Brightness",
    "对比度": "Contrast",
    "饱和度": "Saturation",
    "黑白程度": "Grayscale",
    "模糊": "Blur",
    "恢复默认封面滤镜": "Reset filters",
    "上传的 Logo 保存在当前浏览器。": "Your logo is saved in this browser.",
    "文本设置": "Text",
    "视觉参数": "Visuals",
    "滚动过渡": "Scroll transition",
    "滚动吸附": "Scroll snapping",
    "地球跟随延迟（ms）": "Globe lag (ms)",
    "标题阴影": "Title shading",
    "初始缩放": "Opening zoom",
    "结束缩放": "Final zoom",
    "滚动距离（倍）": "Scroll length (×)",
    "过渡曲线": "Easing",
    "缓入缓出": "Ease in and out",
    "线性": "Linear",
    "先快后慢": "Ease out",
    "先慢后快": "Ease in",
    "地图视觉": "Globe",
    "点密度": "Point density",
    "点阵闪烁": "Twinkle",
    "闪烁方式": "Twinkle style",
    "独立随机呼吸": "Independent pulses",
    "随机明暗 · 平滑变化": "Smooth random",
    "完全随机 · 跳变": "Random steps",
    "稀疏随机闪光": "Scattered flashes",
    "空间波动": "Waves",
    "闪烁周期（秒）": "Period (seconds)",
    "闪烁强度": "Intensity",
    "峰形": "Peak shape",
    "尖峰 · 指数衰减": "Exponential",
    "锥形 · 有限半径": "Cone",
    "圆峰 · 高斯": "Gaussian",
    "隆起高度": "Height",
    "影响半径": "Radius",
    "峰形锐度": "Sharpness",
    "球体缩放": "Globe scale",
    "水平位置": "Horizontal position",
    "垂直位置": "Vertical position",
    "定位横向": "Target X",
    "定位纵向": "Target Y",
    "显示球形轮廓": "Show outline",
    "显示经纬线": "Show latitude and longitude lines",
    "恢复默认视角": "Reset view",
    "作品": "Works",
    "返回首页": "Back home",
    "左右边距": "Side margins",
    "恢复默认边距": "Reset margins",
    "交互设计与游戏": "Interaction & Games",
    "动画和视觉设计": "Animation & Visual Design",
    "播放演示 ↗": "Watch demo ↗",
    "SIGGRAPH Asia 2026 XR · 团队项目": "SIGGRAPH Asia 2026 XR · Team project",
    "查看论文 ↗": "View paper ↗",
    "查看大图 ↗": "View image ↗",
    "下载提案 ↓": "Download proposal ↓",
    "动画 MV": "Animated music video",
    "播放影片 ▷": "Play film ▷",
    "在哔哩哔哩观看 ↗": "Watch on Bilibili ↗",
    "播放短片 ↗": "Play short ↗",
    "43 秒运动测试。": "A 43-second motion study.",
    "8 秒影像练习。": "An eight-second film exercise.",
    "AI 影像原型": "AI film prototype",
    "观看片段 ↗": "Watch excerpt ↗",
    "MORPHOGENESIS · 形态发生": "MORPHOGENESIS",
    "Origin / 15 秒动态实验 · 从细胞分裂到神经组织": "Origin / A 15-second study of cell division and neural branching",
    "查看项目 ↗": "View project ↗",
    "交互原型": "Interactive prototype",
    "流光石": "Lumen Stone",
    "进入体验 ↗": "Launch experience ↗",
    "流光石 · 月亮归巢": "Lumen Stone · Bringing the Moon Home",
    "3D 光影与声音交互 / 石球与灯泡": "Light and sound in 3D / A stone and a light bulb",
    "电影概念提案": "Film proposal",
    "查看提案 ↗": "View proposal ↗",
    "四段交织的历史故事 · 创作计划": "Four interwoven historical stories",
    "下载演示文稿": "Download slides",
    "35 秒短片。": "A 35-second short film.",
    "交互设计与游戏 ↑": "Interaction & Games ↑",
    "WHAT IF? / 项目提案": "WHAT IF? / Film proposal",
    "网页阅读版，原始排版请下载演示文稿。": "Web edition. Download the slides for the original layout.",
    "上一页": "Previous",
    "下一页": "Next",
    "地图数据": "Map data",
    "播放影片": "Play film",
    "返回封面": "Back to cover",
    "阅读提案": "Read proposal",
    "查看原图 ↗": "Full image ↗",
    "重试加载提案": "Retry proposal",
    "选择文字": "Text element",
    "文字内容": "Content",
    "字号（px）": "Size (px)",
    "字体": "Font",
    "恢复这处文字": "Reset this text",
    "修改实时生效，并保存在当前浏览器。": "Changes take effect immediately and are saved in this browser.",
    "品牌名称": "Brand",
    "首页主标题": "Headline",
    "介绍名称": "Name",
    "职业身份": "Professional roles",
    "地点名称": "City",
    "坐标文字": "Coordinates",
    "进入作品链接": "Works link",
    "作品页标题": "Gallery title",
    "分类：动画和视觉设计": "Animation & Visual Design",
    "分类：交互设计与游戏": "Interaction & Games",
    "分类：Prototypes": "Prototypes",
    "项目名称": "Project title",
    "项目类型": "Project type",
    "观看作品链接": "Watch link",
    "页脚文字": "Footer",
    "导航：作品": "Works navigation",
    "导航：关于": "About navigation",
    "跟随页面": "Inherit",
    "无衬线 / 黑体": "Sans serif",
    "衬线 / 宋体": "Serif",
    "等宽字体": "Monospace",
    "楷体": "Kai",
    "页面设置": "Page settings",
    "关闭 ×": "Close ×",
    "设置": "Settings",
    "已保存": "Saved",
    "已保存在当前浏览器": "Saved in this browser",
    "无法保存，请尝试其他图片或检查浏览器存储空间。": "Unable to save. Try another image or check browser storage.",
    "请选择图片文件。": "Choose an image file.",
    "请使用小于 4 MB 的图片。": "Choose an image under 4 MB.",
    "无法读取图片，请换一个文件。": "Unable to read this image. Try another file.",
    "图片过大，未能保存；请上传更小的图片。": "Image too large to save. Choose a smaller file.",
    "我用动画、平面设计和交互设计讲故事。在《青铜回响》中，我主要负责整体叙事、体验引导、地图和交互设计。": "I tell stories through animation, graphic design and interaction. In Echoes in Bronze, I focused on the narrative, visitor guidance, map design and interaction design.",
    "在虚拟工坊中体验铸钟，再敲响实体复制品，听听敲击位置如何改变音高。": "Cast a bell in a virtual workshop, then strike a physical replica to hear how the pitch changes depending on where you strike it.",
    "我主要负责整体叙事、体验引导、地图设计和交互设计。": "My role included shaping the overall narrative, planning how to guide visitors, and designing the map and interactions.",
    "我仔细研究了佛山祖庙《穆桂英挂帅》陶塑瓦脊上的人物，用粤语写下了全部台词。观众可以点击屋脊上的人物，听他们讲故事。": "I studied the ceramic figures depicting Mu Guiying Takes Command on the roof of Foshan’s Ancestral Temple and wrote their dialogue in Cantonese. Select a character to hear their story.",
    "我把四种表情放进一座神秘的神殿，边听《APT.》边编动作，让它们各自踩着节拍弹跳、旋转。": "I put four emojis in a mysterious temple and choreographed their jumps and spins to the beat of APT.",
    "2176 年，义肢剑士本田仁光独自走进东京街区，寻找盘踞于此的机甲。": "In 2176, a swordsman with prosthetic limbs enters a Tokyo district alone to confront the machine that controls it.",
    "一棵心口发光的巨树照亮了林中小小的人影。": "A giant tree casts light from its heart onto a tiny figure in the forest.",
    "沿岸的木屋和栈桥把视线引向远山。": "Cabins and piers along the shore lead the eye to distant mountains.",
    "以紫红色块和强烈的明暗反差处理人物肖像。": "A portrait built from blocks of magenta and deep contrasts of light and shadow.",
    "一束冷光落在残存的拱门和水面上。": "A shaft of cool light falls across a ruined arch and the water below.",
    "按住拿起、拖动后松手，观察光影与运动。可切换石球和灯泡模式，调整光色、亮度与运动手感；首次操作后启用声音。": "Hold and drag to pick it up, then release it to watch it roll home. Switch between stone and bulb, adjust the lighting and motion, and listen as the sound begins on first interaction.",
    "音乐剧改编构想，以诗歌和舞台叙事串起秋瑾追求自由的历程。": "A musical theatre proposal tracing Qiu Jin’s pursuit of freedom through poetry and performance.",
    "基于 Bad Piggies 的非官方衍生设计，探索玩家对战与对抗电脑的回合制策略玩法。": "An unofficial spin-off of Bad Piggies exploring turn-based strategy against another player or a computer opponent.",
    "我在广州，以 HONDA TEC 的名字创作动画、平面设计和交互作品。我喜欢从一个具体的问题出发。比如，敲在同一件青铜乐器的不同位置，为什么会听到不同的音高？": "I’m based in Guangzhou and make animation, graphic design and interactive work as HONDA TEC. I like to start with a specific question. Why does the same bronze instrument produce different pitches when struck in different places?",
    "在团队项目": "In our team project ",
    "中，我主要负责整体叙事、体验引导、地图设计和交互设计。我关注的是，观众走进虚拟工坊后，如何知道往哪走、下一步做什么，以及怎样从铸钟的故事自然过渡到亲手敲响实体钟。这个项目收录于 SIGGRAPH Asia 2026 XR。": ", my main responsibilities were shaping the overall narrative, guiding visitors through the experience, and designing the map and interactions. How would visitors know where to go and what to do next? How could the story of casting a bell lead naturally to striking its physical replica? The project was featured in SIGGRAPH Asia 2026 XR.",
    "做动画时，我也常从细节开始。": "My animations often begin with a small detail. ",
    "的灵感来自猫舌上的倒刺。放大后，那些细小的纹理让我想到了鲨鱼皮。我想试试，能不能让观众跟着镜头从一种生物走进另一种生物，直到镜头拉远才察觉变化。": " began with the tiny spines on a cat’s tongue. Under magnification, they reminded me of shark skin. Could a camera travel from one animal to another without the viewer noticing until it pulled back?",
    "Natural Earth 世界陆地与人口估计。点密度按国家人口除以球面面积计算，并进行对数压缩以保证可读性；不代表城市级实际人口密度。隆起为个人位置的视觉表达。": "Land boundaries and population estimates from Natural Earth. Point density uses a logarithmic scale based on national averages. The raised point marks a personal location.",
    "全部": "All",
    "网站设计": "Web design",
    "从猫舌到鲨鱼皮 ↗": "From a cat’s tongue to shark skin ↗",
    "两种动物的表面有相似的纹理。如果镜头沿着纹理移动，观众会在什么时候发现动物已经变了？": "The surfaces share a similar texture. As the camera follows the ridges, when will viewers notice they’re looking at a different animal?",
    "让侧光勾出薄膜 ↗": "Tracing a membrane with light ↗",
    "用黑底和象牙色侧光研究六种生命形态，观察光线如何显露组织的厚度。": "I studied six living forms against black, using ivory side light to reveal the thickness of each tissue.",
    "第八帧，打破圆形 ↗": "Frame eight, breaking the circle ↗",
    "第一版延续了细胞的圆形轮廓。第二版让神经分支伸向留白，把视线带向下一次运动。": "The first version repeated the cell’s round outline. In the second, a neural branch extends into empty space, leading the eye toward the next movement.",
    "Origin · 15 秒 ↗": "Origin · 15 seconds ↗",
    "从九张独立关键帧出发，用可灵探索第一次分裂的停顿与后续变化的节奏。": "Starting with nine independent keyframes, I used Kling to explore the pause before the first division and the pace of those that followed.",
    "下一眼看哪里？ ↗": "Where will the eye go next? ↗",
    "比较两个版本后，我开始在生成下一段影像前，先判断观众的视线会落在哪里。": "Comparing two versions taught me to decide where the viewer should look before generating the next shot.",
    "把广州变成一个坐标 ↗": "Locating Guangzhou ↗",
    "用点阵描绘人口分布，让广州附近的点逐渐隆起。拖动地球时，阻尼让旋转缓慢停下。": "Dots map population density and rise around Guangzhou. Drag the globe and release it to feel the rotation gradually slow.",
    "主导航": "Main navigation",
    "作品分类": "Categories",
    "关闭作品详情": "Close details",
    "关闭项目提案": "Close proposal",
    "网站主题": "Theme",
    "个人照片位置": "Portrait",
    "切换人像动作": "Switch portrait pose",
    "张开双臂": "Welcome",
    "低头": "Looking down",
    "双手抱胸": "Arms crossed",
    "自定义照片": "Custom portrait",
    "展开或收起个人介绍": "Toggle profile",
    "收起个人介绍": "Close profile",
    "筛选创作记录": "Filter studio entries",
    "切换作品": "Select image",
    "关闭页面设置": "Close page settings",
    "交互人口地图": "Interactive population map",
    "人口分布点阵地球，左键或右键拖动，或使用方向键旋转": "Rotate the globe by dragging or using the arrow keys",
    "HONDA TEC 首页": "HONDA TEC home",
    "关闭框架调整": "Close layout",
    "关闭图像设计": "Close images",
    "关闭文本设置": "Close text",
    "关闭视觉参数": "Close visuals"
  },
  "zh": {
    "Home": "首页",
    "Works": "作品",
    "Studio": "工作室",
    "About": "关于",
    "Edit Mode": "编辑模式",
    "Prototypes": "原型",
    "otherworks": "其他作品",
    "Studio ": "工作室 ",
    "HONDA TEC": "HONDA TEC",
    "Studio | HONDA TEC": "工作室 | HONDA TEC",
    "MORPHOGENESIS · 形态发生": "形态发生",
    "流光石 · 月亮归巢": "流光石 · 月亮归巢",
    "AIM3193 / MORPHOGENESIS · Ideation": "AIM3193 / 形态发生 · 构思",
    "AIM3193 / MORPHOGENESIS · Visual Journey": "AIM3193 / 形态发生 · 视觉研究",
    "AIM3193 / MORPHOGENESIS · Working Log": "AIM3193 / 形态发生 · 创作日志",
    "AIM3193 / MORPHOGENESIS · Motion Study": "AIM3193 / 形态发生 · 动态实验",
    "AIM3193 / MORPHOGENESIS · Reflection": "AIM3193 / 形态发生 · 反思",
    "HONDA TEC / Interaction": "HONDA TEC / 交互设计",
    "Echoes in Bronze": "青铜回响",
    "Memories upon the Ceramic Roof": "陶脊上的记忆",
    "Retro Marble Run": "复古弹珠轨道",
    "Qiu Jin: Unbound": "秋瑾",
    "Vanitas": "虚空",
    "Lake": "湖畔",
    "Portrait": "肖像",
    "Relic": "遗迹",
    "Sugar Petals": "糖花瓣",
    "The Gliders": "滑翔者",
    "Piggies at War": "小猪战争",
    "分类：Prototypes": "分类：原型"
  },
  "casual": {"叙事设计师": "Narrative Designer"}
};
Object.assign(dictionaries.en, {
  "项目回顾": "Project retrospective",
  "浏览作品 ↗": "View work ↗",
  "渲染时间不够，怎样保住节奏？": "Keeping the pace on a render budget",
  "四人小组里，我担任导演，参与世界观、分镜、动画、剪辑和音效。我们主要用 Blender，也使用了现成资产。": "I directed a team of four and worked on the world, storyboards, animation, edit and sound. We used Blender and incorporated existing assets.",
  "渲染时间有限，一些动作和效果只能舍弃。成片的节奏是我最满意的地方。再剪一次，我会先用低精度预览试动作，确定每个镜头需要的帧数，再分配渲染时间。": "We cut several movements and effects to finish rendering on time. The rhythm of the final cut is what I’m happiest with. For another pass, I’d block the action in low-resolution previews and time each shot before committing to a render.",
  "给瓦脊上的人物写粤语台词": "Giving the figures on the roof a Cantonese voice",
  "我们四个人去佛山祖庙实地采集和扫描。我负责叙事、台词、交互和界面设计，也参与了扫描与部分 Unreal Engine 5 场景制作。": "Our team of four visited Foshan’s Ancestral Temple to document and scan the site. I led narrative, dialogue, interaction and UI design, and contributed to scanning and scene work in Unreal Engine 5.",
  "我逐个研究《穆桂英挂帅》瓦脊上的人物，再用粤语为他们写台词。点击一个人物，就能听到他的故事。试玩时画面偶尔卡顿。下一轮我想先排查卡顿，再用人物特写引导观众找到说话的人。": "I researched each figure from Mu Guiying Takes Command and wrote their lines in Cantonese. Selecting a figure lets you hear their story. The experience stuttered during play. I’d tackle that first, then use close-ups to guide the viewer to the speaker.",
  "先听节拍，再决定怎么跳": "Letting the beat shape the bounce",
  "这次 Blender 个人练习从弹跳球开始。我把音乐放进时间线，边听边试动作，再把四种表情分配到不同乐段。": "This solo Blender exercise started with a bouncing ball. I put the song on the timeline, improvised movements to the beat and assigned four expressions to different musical phrases.",
  "我给网上找到的白模重新上色、调材质，为每个角色绑了三根骨骼。挤压、拉伸和旋转让同一个节拍有了不同的情绪。时间只够完成三十多秒。如果继续，我想把这套动作发展成整首歌的编舞。": "I repainted existing models, adjusted their materials and rigged each character with three bones. Squash, stretch and spins gave the same beat different moods. I finished just over thirty seconds. I’d like to extend the choreography across the whole song.",
  "从四条时间线里选出一个画面": "Choosing one image from four timelines",
  "提案里有四条架空历史线。做视觉报告时，我选了 1832 年巴黎六月起义这一支，把未来动力装甲放进十九世纪的街道。": "The proposal follows four alternate histories. For the visual report, I chose the June Rebellion in Paris in 1832 and put futuristic powered armor on a nineteenth-century street.",
  "我用 AI 辅助制作了三张关键画面。下一步想把三张图按顺序给人看，先不解释设定，看看观众能否辨认时代，又在哪一张开始察觉历史发生了偏移。": "I developed three key images with AI assistance. Next I’d show them in sequence without giving away the premise and ask when viewers recognize the period and when they first sense history diverging.",
  "把一首词变成一场戏": "Turning a poem into a scene",
  "整理秋瑾的生平时，我把音乐剧提案分成几个转折点，从《小住京华》到留学日本，再到归国与起义。": "I organized the musical proposal around turning points in Qiu Jin’s life, from her poem about Beijing to her studies in Japan, return to China and revolutionary work.",
  "如果只按年份推进，角色的选择很容易被事件淹没。下一稿我想从《小住京华》试写一段独唱，让观众先听见她为什么想离开。": "A chronology can bury the choices a character makes. For the next draft, I’d try a solo built around the Beijing poem so the audience hears why she wants to leave.",
  "把造车和对战接起来": "Connecting construction to turn-based play",
  "这份非官方游戏设计提案采用早期游戏的世界观。我把战车组装放在核心位置，再分出玩家对战和对抗电脑两种模式。": "This unofficial design proposal draws on the original game setting. I put vehicle assembly at the center and outlined two modes, competitive play and battles against the computer.",
  "目前还停留在规则和美术方向的设计阶段。我想先用纸面原型模拟两个回合，观察不同组装方案会不会让玩家做出不同选择。": "The project is at the rules and art direction stage. I’d test two turns on paper to see whether changing the vehicle build changes the decisions players make."
});
dictionaries.zh["Working Logs"] = "创作日志";
Object.assign(dictionaries.en, {
  "铸完一口钟，下一步往哪走？": "After casting the bell, where do you go?",
  "观众走进虚拟工坊，怎么知道该往哪走、下一步做什么？我在设计地图时，也得想清楚，怎样让铸钟的故事延续到观众亲手敲响实体钟的那一刻。": "How do visitors find their way through the virtual workshop and know what to do next? While designing the map, I also had to consider how to carry the story of casting a bell into the moment visitors strike the physical replica.",
  "第八帧，打破圆形": "Frame eight, breaking the circle",
  "对比两版画面 ↗": "Compare both frames ↗",
  "动画师": "Animator",
  "交互设计师": "Interaction Designer",
  "叙事设计师": "Narrative Designer",
  "看《青铜回响》": "View Echoes in Bronze",
  "探索地球": "Explore globe",
  "关于我 ↗": "About me ↗",
  "精选作品": "Selected works",
  "全部作品 ↓": "All works ↓",
  "全部作品": "All works",
  "佛山祖庙 · 交互叙事": "Foshan · Interactive storytelling",
  "动画短片 · 导演": "Short film · Director",
  "四人团队 · 叙事、粤语台词、交互和界面设计": "Team of four · Narrative, Cantonese dialogue, interaction and UI design",
  "复制链接": "Copy link",
  "已复制": "Link copied",
  "工作室手记 ↗": "Studio notes ↗",
  "从项目背后的一道问题读起": "The questions behind my work",
  "从第 19 秒看起": "Watch from 0:19",
  "对比第八帧": "Compare frame eight",
  "第一版 · 切到第二版": "V1 · Show V2",
  "第二版 · 切到第一版": "V2 · Show V1"
});
const languageMenu = document.querySelector('#language-menu');
const picker = languageMenu.querySelector('summary');
const languages = languageMenu.querySelectorAll('[data-language-choice]');
const original = new WeakMap();
const key = 'honda-language';
let mode = navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
try {
  const saved = localStorage.getItem(key);
  if (Object.hasOwn(dictionaries, saved)) mode = saved;
} catch {}

function translate(value) {
  const label = value.trim();
  const entry = dictionaries[mode][label];
  if (typeof entry === 'string') return value.replace(label, () => entry);
  if (mode === 'en' && label.startsWith('查看详情 · ')) return label.replace('查看详情', 'View details');
  return value;
}

function localize(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (!node.data.trim()) return;
    const saved = original.get(node);
    const source = saved && saved.output === node.data ? saved.source : node.data;
    const output = translate(source);
    if (output !== source || saved) original.set(node, {source,output});
    if (node.data !== output) node.data = output;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script,style,svg,textarea,output,[translate=no]')) return;
  if (node.hasAttribute('aria-label')) {
    const source = original.get(node) ?? node.getAttribute('aria-label');
    original.set(node,source);
    node.setAttribute('aria-label',translate(source));
    if (node.matches('.portrait-slot')) node.title=translate(source);
  }
  for (const child of node.childNodes) localize(child);
}
function applyLanguage() {
  const label = {zh:'中文',en:'EN',casual:'Casual'}[mode];
  picker.textContent = label;
  picker.setAttribute('aria-label', (mode === 'en' ? 'Language, ' : '语言，') + label);
  for (const choice of languages) {
    choice.setAttribute('aria-pressed', String(choice.dataset.languageChoice === mode));
  }
  document.documentElement.lang = mode === 'en' ? 'en' : 'zh-CN';
  document.documentElement.dataset.language = mode;
  localize(document.body);
  localize(document.querySelector('title'));
  document.querySelectorAll('.text-target').forEach(target => target.onchange?.());
}
for (const choice of languages) {
  choice.addEventListener('click', () => {
    mode = choice.dataset.languageChoice;
    try { localStorage.setItem(key,mode); } catch {}
    applyLanguage();
    languageMenu.open = false;
    picker.focus({preventScroll:true});
  });
}

// Both navigation popovers use the same disclosure and keyboard behavior.
for (const menu of document.querySelectorAll('.nav-tools details')) {
  const summary = menu.querySelector('summary');
  const choices = [...menu.querySelectorAll('button')];
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      event.preventDefault();
      event.stopPropagation();
      menu.open = false;
      summary.focus({preventScroll:true});
      return;
    }
    const step = {ArrowDown:1,ArrowUp:-1}[event.key];
    if (!step) return;
    event.preventDefault();
    menu.open = true;
    const index = choices.indexOf(event.target);
    const next = index < 0 ? (step > 0 ? 0 : choices.length - 1)
      : (index + step + choices.length) % choices.length;
    choices[next].focus({preventScroll:true});
  });
}
applyLanguage();
new MutationObserver(records => {
  for (const record of records) {
    if (record.target.closest?.('svg,output,#language-menu,textarea')) continue;
    for (const node of record.addedNodes) localize(node);
  }
}).observe(document.body,{childList:true,subtree:true});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  languageMenu.open = false;
  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(dictionaries, saved)) mode = saved;
  } catch {}
  applyLanguage();
});
})();
