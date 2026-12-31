// Not Blood: Blood has no bindings for WinForms or WebView2. This Windows host only
// watches files, keeps Blood's renderer running, saves feedback and notifies T3.
// Everything on screen is the shadcn/ui page in ui/.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

// One watched picture or Blood project. Each one is a tab in the page.
sealed class Source {
    public string Path, Name, Work, Mesh;
    public bool Project, Strip;
    public DateTime Stamp, MeshStamp;
    public Dictionary<string,string> Pictures;
    // The poses the character can be shown in, as Blood lists them: { name, says }. The first is the one it rests in.
    public object Poses = new object[0];
    public string Revision { get { return Stamp.Ticks + "-" + MeshStamp.Ticks; } }
    DateTime MeshNow { get { return Mesh == null ? DateTime.MinValue : File.GetLastWriteTimeUtc(Mesh); } }
    public bool Stale { get { return File.GetLastWriteTimeUtc(Path) != Stamp || MeshNow != MeshStamp; } }

    // Returns null for a JSON file that is not a Blood project.
    public static Source Read(FileInfo file, string work) {
        var source = new Source { Path = file.FullName, Stamp = file.LastWriteTimeUtc, Work = work,
            Name = System.IO.Path.GetFileNameWithoutExtension(file.Name) };
        if (Is(file, ".png")) {
            const string suffix = "_turntable_strip";
            source.Strip = source.Name.EndsWith(suffix, StringComparison.OrdinalIgnoreCase);
            if (source.Strip) source.Name = source.Name.Substring(0, source.Name.Length - suffix.Length);
            source.ReadPoses(System.IO.Path.ChangeExtension(file.FullName, ".json"));
            return source;
        }
        source.Project = true;
        if (Is(file, ".py")) return source;
        var data = new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(File.ReadAllText(file.FullName));
        object value;
        if (data == null || !data.TryGetValue("schema", out value) || !IsSchema(value, "project/v1")) return null;
        if (data.TryGetValue("name", out value) && !String.IsNullOrWhiteSpace(value as string)) source.Name = (string)value;
        if (data.TryGetValue("base_mesh", out value) && !String.IsNullOrEmpty(value as string))
            source.Mesh = System.IO.Path.Combine(work, (string)value);
        object parts, who;
        var studio = data.TryGetValue("studio", out value) ? value as Dictionary<string,object> : null;
        if (studio != null && studio.TryGetValue("parts", out parts) && studio.TryGetValue("who", out who))
            source.Mesh = System.IO.Path.Combine(work, Convert.ToString(parts), who + "_face_v.bin");
        source.MeshStamp = source.MeshNow;
        return source;
    }
    // Files saved before the rename to Blood Render start with human_blood and still open.
    static bool IsSchema(object value, string kind) {
        return value as string == "blood_render." + kind || value as string == "human_blood." + kind;
    }
    // A picture with one panel per pose has its notes beside it. They count as part of its revision, like a mesh.
    void ReadPoses(string notes) {
        if (!File.Exists(notes)) return;
        var data = new JavaScriptSerializer().DeserializeObject(File.ReadAllText(notes)) as Dictionary<string,object>;
        object value;
        if (data == null || !data.TryGetValue("schema", out value) || !IsSchema(value, "poses/v1")) return;
        Poses = data["poses"];
        Name = (string)data["name"];
        Mesh = notes;
        MeshStamp = MeshNow;
    }
    // Left, top, right and bottom of everything drawn, in picture pixels, or null.
    public static double[] Around(System.Collections.IEnumerable strokes) {
        var points = (strokes ?? new object[0]).Cast<System.Collections.IEnumerable>()
            .SelectMany(line => line.Cast<System.Collections.IEnumerable>())
            .Select(point => point.Cast<object>().Select(Convert.ToDouble).ToArray()).ToArray();
        return points.Length == 0 ? null : new[] { points.Min(p => p[0]), points.Min(p => p[1]), points.Max(p => p[0]), points.Max(p => p[1]) };
    }
    public static bool Is(FileInfo file, string extension) {
        return file.Extension.Equals(extension, StringComparison.OrdinalIgnoreCase);
    }

    // The model's own pictures, then the files in its .refs folder. The page parses the view names.
    public List<object> References() {
        var found = new List<object>();
        foreach (var pair in Pictures ?? new Dictionary<string,string>()) {
            if (String.IsNullOrWhiteSpace(pair.Value)) continue;
            try { Add(found, pair.Key, new FileInfo(System.IO.Path.Combine(System.IO.Path.GetDirectoryName(Path), pair.Value))); }
            catch (ArgumentException) { }
            catch (NotSupportedException) { }
        }
        var folder = new DirectoryInfo(Path + ".refs");
        if (folder.Exists)
            foreach (var file in folder.GetFiles().OrderBy(f => f.Name, StringComparer.OrdinalIgnoreCase))
                Add(found, System.IO.Path.GetFileNameWithoutExtension(file.Name), file);
        return found;
    }
    static void Add(List<object> found, string view, FileInfo file) {
        if (file.Exists && (Is(file, ".png") || Is(file, ".jpg") || Is(file, ".jpeg")))
            found.Add(new { view, path = file.FullName, stamp = file.LastWriteTimeUtc.Ticks.ToString() });
    }
}

// One submission from the inbox. The agent moves handled pairs into inbox/addressed.
sealed class Note { public string Image; public Dictionary<string,object> Data; public double[] Around; public string[] Files; public string Folder; }

// Only the active mesh stays resident. A changed project or mesh starts a fresh worker.
sealed class OrbitRenderer {
    readonly string renderer;
    readonly Stopwatch idle = new Stopwatch();
    Process worker;
    long patience = 5000;               // a mesh that takes long to load stays longer
    string project, revision, says = "";
    Stopwatch loading;
    int posed;
    Dictionary<string,string> pictures;
    object poses;
    public OrbitRenderer(string renderer) { this.renderer = renderer; }

    public void ReleaseIdle() {
        if (!Monitor.TryEnter(this)) return;
        try { if (worker != null && idle.ElapsedMilliseconds > patience) Stop(); }
        finally { Monitor.Exit(this); }
    }
    void Stop() {
        if (worker == null) return;
        worker.StandardInput.Close();
        worker.Dispose();
        worker = null;
    }
    // Starts a worker for this project unless one is ready.
    void Ready(Source source) {
        if (worker == null || worker.HasExited || project != source.Path || revision != source.Revision) {
            Stop();
            loading = Stopwatch.StartNew();
            worker = Process.Start(new ProcessStartInfo(renderer, "review-stream \"" + source.Path + "\" --pictures --poses") {
                WorkingDirectory = source.Work, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true
            });
            project = source.Path; revision = source.Revision;
            // Blood sends the model's picture list and its poses once, before any binary frames.
            string header = worker.StandardOutput.ReadLine(), list = worker.StandardOutput.ReadLine();
            if (list == null) { Stop(); throw new IOException("Blood could not load this project"); }
            pictures = new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(header);
            poses = new JavaScriptSerializer().DeserializeObject(list);
            posed = 0; says = "";
        }
        source.Pictures = pictures;
        source.Poses = poses;
    }
    byte[] Read(int length) {
        var bytes = new byte[length];
        for (int offset = 0; offset < length;) {
            int n = worker.StandardOutput.BaseStream.Read(bytes, offset, length - offset);
            if (n == 0) { Stop(); throw new IOException("Blood stopped before returning a frame"); }
            offset += n;
        }
        if (loading != null) { patience = loading.ElapsedMilliseconds > 4000 ? 600000 : 5000; loading = null; }
        idle.Restart();
        return bytes;
    }
    void Ask(string line) {
        // Blood reads UTF-8, and picture paths can hold any letter.
        var bytes = new UTF8Encoding(false).GetBytes(line + "\n");
        worker.StandardInput.BaseStream.Write(bytes, 0, bytes.Length);
        worker.StandardInput.BaseStream.Flush();
    }
    // Returns size * size BGR24 pixels, exactly as Blood streams them, and what stretches in the pose.
    public Tuple<byte[],string> Frame(Source source, int yaw, int pitch, string pace, int pose) {
        lock (this) {
            Ready(source);
            if (pose != posed) {
                Ask("says pose:" + pose);
                says = worker.StandardOutput.ReadLine();
                if (says == null) { Stop(); throw new IOException("Blood stopped before finishing the pose"); }
                posed = pose;
            }
            int size = pace == "drag" ? 384 : pace == "play" ? 640 : 1280;
            Ask("yaw:" + yaw + ":" + pitch + (size == 1280 ? "" : ":" + pace) + " pose:" + pose);
            return Tuple.Create(Read(size * size * 3), says);
        }
    }
    // A picture's millimetre grid: Blood's description of it as JSON, and its BGR24 pixels.
    public byte[] Grid(Source source, string request, out string about) {
        lock (this) {
            Ready(source);
            Ask("grid\t" + request);
            about = Encoding.UTF8.GetString(Read(BitConverter.ToInt32(Read(4), 0)));
            var head = new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(about);
            if (head.ContainsKey("error")) throw new InvalidDataException((string)head["error"]);
            return Read((int)head["width"] * (int)head["height"] * 3);
        }
    }
}

sealed class Review : Form {
    const string Origin = "https://review.invalid/";
    readonly string folder, inbox, thread;
    readonly bool follow, dark;
    readonly string home = AppDomain.CurrentDomain.BaseDirectory;
    readonly string work;
    readonly OrbitRenderer orbit;
    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill };
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = Int32.MaxValue };
    // Files named by the CLI, with the folder their relative mesh paths start from.
    readonly Dictionary<string,string> opened = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
    readonly Dictionary<string,Source> sources = new Dictionary<string,Source>(StringComparer.OrdinalIgnoreCase);
    readonly Dictionary<string,DateTime> ignored = new Dictionary<string,DateTime>(StringComparer.OrdinalIgnoreCase);
    readonly FileSystemWatcher watcher;
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval = 50 };
    // Feedback on disk by id. A sent file never changes, so each one is read once.
    readonly Dictionary<string,Note> notes = new Dictionary<string,Note>();
    // One maker at a time for each model.
    readonly System.Collections.Concurrent.ConcurrentDictionary<string,object> living = new System.Collections.Concurrent.ConcurrentDictionary<string,object>();
    // Notes being saved. Their files arrive first, so the JSON never lists one that is missing.
    readonly HashSet<string> saving = new HashSet<string>();
    HashSet<string> pictures = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
    volatile bool dirty = true;
    // Unsent feedback lives in the page, so the page decides whether the window may close.
    bool guard;
    // Saved notes the thread has not been told about, and how the last try went: sending, busy, asking or failed.
    readonly HashSet<string> untold = new HashSet<string>();
    string delivery = "sending";
    Task<string> telling;
    DateTime nextTell;
    int ticks;
    string state = "{}";

    public Review(string path, string target, bool follow = false) {
        this.follow = follow;
        folder = Path.GetFullPath(path);
        inbox = Path.Combine(folder, "inbox");
        work = Path.GetFullPath(Path.Combine(home, ".."));
        orbit = new OrbitRenderer(Path.Combine(work, "blood_render.exe"));
        Guid id;
        thread = Guid.TryParse(target, out id) ? id.ToString() : null;
        Directory.CreateDirectory(folder);
        if (File.Exists(Path.Combine(inbox, "untold.txt"))) untold.UnionWith(File.ReadAllLines(Path.Combine(inbox, "untold.txt")));
        dark = (Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize",
            "AppsUseLightTheme", 1) ?? 1).Equals(0);
        Text = "Blood Review";
        Icon = Mark();
        // Same value as --color-sidebar in ui/src/index.css, so opening never flashes.
        BackColor = web.DefaultBackgroundColor = dark ? Color.FromArgb(25, 25, 25) : Color.FromArgb(246, 246, 245);
        float scale = DeviceDpi / 96f;
        var area = Screen.FromPoint(Cursor.Position).WorkingArea;
        ClientSize = new Size(Math.Min((int)(1320 * scale), area.Width - 40), Math.Min((int)(860 * scale), area.Height - 80));
        MinimumSize = new Size((int)(860 * scale), (int)(560 * scale));
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(web);
        watcher = new FileSystemWatcher(folder);
        FileSystemEventHandler signal = delegate { dirty = true; };
        watcher.Changed += signal; watcher.Created += signal; watcher.Deleted += signal;
        watcher.Renamed += delegate { dirty = true; };
        watcher.EnableRaisingEvents = true;
        timer.Tick += delegate {
            // Reference pictures and followed projects can sit outside the watched folder.
            if (++ticks % 20 == 0) { orbit.ReleaseIdle(); dirty = true; }
            if (dirty || sources.Values.Any(s => s.Stale)) Scan();
            Tell();
        };
        Load += delegate { Start(); };
        FormClosing += delegate(object sender, FormClosingEventArgs e) {
            if (!guard || e.CloseReason == CloseReason.WindowsShutDown) return;
            e.Cancel = true;
            web.CoreWebView2.PostWebMessageAsJson("{\"type\":\"close\"}");
        };
        FormClosed += delegate { timer.Dispose(); watcher.Dispose(); TellBeforeClosing(); };
    }

    async void Start() {
        try {
            CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(home, "webview2"));
            string cache = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "BloodReview");
            await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, cache));
        } catch (Exception ex) {
            MessageBox.Show(this, ex is WebView2RuntimeNotFoundException
                ? "Blood Review needs the Microsoft Edge WebView2 Runtime. Install it from https://go.microsoft.com/fwlink/p/?LinkId=2124703 and open Blood Review again."
                : "Blood Review could not start its window.\n\n" + ex.Message, "Blood Review");
            Close();
            return;
        }
        var core = web.CoreWebView2;
        core.Settings.AreDefaultContextMenusEnabled = false;
        // Reload or browser zoom would drop unsent marks or fight the canvas zoom.
        core.Settings.AreBrowserAcceleratorKeysEnabled = false;
        core.Settings.IsZoomControlEnabled = false;
        core.Settings.IsStatusBarEnabled = false;
        core.AddWebResourceRequestedFilter(Origin + "*", CoreWebView2WebResourceContext.All);
        core.WebResourceRequested += Serve;
        core.NavigationStarting += (s, e) => { if (!e.Uri.StartsWith(Origin)) e.Cancel = true; };
        core.NewWindowRequested += (s, e) => { e.Handled = true; };
        core.DocumentTitleChanged += delegate { Text = core.DocumentTitle; };
        core.ProcessFailed += (s, e) => {
            guard = false;
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) core.Reload();
        };
        Scan();
        core.Navigate(Origin);
        timer.Start();
    }

    // The page's whole API. Responses are built on the window thread, slow work runs off it.
    async void Serve(object sender, CoreWebView2WebResourceRequestedEventArgs e) {
        using (e.GetDeferral()) {
            byte[] body;
            string type = "application/json", headers = "";
            int status = 200;
            try {
                var uri = new Uri(e.Request.Uri);
                var query = System.Web.HttpUtility.ParseQueryString(uri.Query);
                Dictionary<string,object> input = null;
                byte[] upload = uri.AbsolutePath == "/attach" ? Bytes(e.Request.Content) : null;
                if (e.Request.Method == "POST" && upload == null)
                    using (var reader = new StreamReader(e.Request.Content, Encoding.UTF8))
                        input = json.Deserialize<Dictionary<string,object>>(reader.ReadToEnd());
                object reply = null;
                body = null;
                switch (uri.AbsolutePath) {
                    case "/":
                        type = "text/html; charset=utf-8";
                        body = File.ReadAllBytes(Path.Combine(home, @"ui\dist\index.html"));
                        break;
                    case "/state":
                        body = Encoding.UTF8.GetBytes(state);
                        break;
                    case "/frame": {
                        var source = sources[query["source"]];
                        int yaw = Int32.Parse(query["yaw"]), pitch = Int32.Parse(query["pitch"]);
                        int pose = Int32.Parse(query["pose"]);
                        string pace = query["pace"];
                        type = "application/octet-stream";
                        headers = Stamp(source);
                        var frame = await Task.Run(() => orbit.Frame(source, yaw, pitch, pace, pose));
                        body = frame.Item1;
                        headers += "\nX-Says: " + Uri.EscapeDataString(frame.Item2);
                        dirty = true;
                        break;
                    }
                    case "/live": {
                        var source = sources[query["source"]];
                        string made = source.Revision;
                        type = "application/octet-stream";
                        var live = await Task.Run(() => Live(source, made, query["kept"] == "1"));
                        body = live.Item1;
                        headers = "\nX-Revision: " + live.Item2;
                        break;
                    }
                    case "/grid": {
                        var source = sources[query["source"]];
                        string path = query["path"], about = null;
                        if (!pictures.Contains(path)) throw new FileNotFoundException("Not a reference picture");
                        string request = String.Join("\t", query["view"], path, query["width"], query["height"], query["zoom"], query["right"], query["up"], query["at"]);
                        type = "application/octet-stream";
                        body = await Task.Run(() => orbit.Grid(source, request, out about));
                        headers = "\nX-Grid: " + about;
                        break;
                    }
                    case "/still": {
                        var source = sources[query["source"]];
                        type = "image/png";
                        headers = Stamp(source);
                        body = await Task.Run(() => File.ReadAllBytes(source.Path));
                        break;
                    }
                    case "/note": {
                        string image = notes[query["id"]].Image;
                        type = "image/png";
                        body = await Task.Run(() => File.ReadAllBytes(image));
                        break;
                    }
                    case "/picture": {
                        string path = query["path"];
                        if (!pictures.Contains(path)) throw new FileNotFoundException("Not a reference picture");
                        type = path.EndsWith(".png", StringComparison.OrdinalIgnoreCase) ? "image/png" : "image/jpeg";
                        body = await Task.Run(() => File.ReadAllBytes(path));
                        break;
                    }
                    case "/reference":
                        // The dialog opens after this request is answered, and reports back as a message.
                        var target = sources[(string)input["source"]];
                        BeginInvoke((Action)(() => {
                            string result, error = null;
                            try { result = AddReference(target, input); }
                            catch (Exception ex) { result = "failed"; error = ex.Message; }
                            web.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { type = "reference", path = target.Path, result, error }));
                        }));
                        break;
                    case "/begin":
                        string begun = DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fff") + "-" + Guid.NewGuid().ToString("N");
                        saving.Add(begun);
                        reply = new { id = begun };
                        break;
                    case "/attach": {
                        if (!saving.Contains(query["id"])) throw new ArgumentException("Not a note being saved");
                        string files = Path.Combine(inbox, query["id"] + ".files"), wanted = query["name"];
                        reply = new { name = await Task.Run(() => Attach(files, wanted, upload)) };
                        break;
                    }
                    case "/discard": {
                        // Only a folder this window just made for a note that was never saved.
                        string files = Path.Combine(inbox, (string)input["id"] + ".files");
                        if (saving.Remove((string)input["id"]) && Directory.Exists(files)) Directory.Delete(files, true);
                        break;
                    }
                    case "/attachment": {
                        var sent = notes[query["id"]];
                        string file = Path.Combine(sent.Folder, sent.Files.First(f => f == query["name"]));
                        type = Picture(file) ?? "application/octet-stream";
                        body = await Task.Run(() => File.ReadAllBytes(file));
                        break;
                    }
                    case "/submit":
                        reply = new { id = Save(input) };
                        dirty = true;
                        break;
                    case "/notify":
                        nextTell = DateTime.MinValue; // Try again now.
                        if (telling == null) delivery = "sending";
                        dirty = true;
                        break;
                    case "/guard":
                        guard = (bool)input["on"];
                        break;
                    case "/close":
                        guard = false;
                        BeginInvoke((Action)Close);
                        break;
                    default:
                        status = 404;
                        break;
                }
                if (body == null) body = Encoding.UTF8.GetBytes(json.Serialize(reply));
            } catch (Exception ex) {
                status = 500; type = "text/plain; charset=utf-8"; headers = "";
                body = Encoding.UTF8.GetBytes(ex.Message);
            }
            if (IsDisposed) return;
            e.Response = web.CoreWebView2.Environment.CreateWebResourceResponse(new MemoryStream(body), status,
                status == 200 ? "OK" : "Failed", "Content-Type: " + type + "\nCache-Control: no-store" + headers);
        }
    }
    // The model for the graphics card, kept on disk so it opens at once next time. A note beside it names the revision and the build it came from.
    Tuple<byte[],string> Live(Source source, string revision, bool kept) {
        string folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "BloodReview", "live"), name;
        using (var hash = System.Security.Cryptography.SHA256.Create())
            name = BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(source.Path.ToLowerInvariant())), 0, 12).Replace("-", "");
        string file = Path.Combine(folder, name + ".live"), notes = Path.Combine(folder, name + ".txt"), renderer = Path.Combine(work, "blood_render.exe");
        string tag = revision + " " + File.GetLastWriteTimeUtc(renderer).Ticks;
        lock (living.GetOrAdd(name, _ => new object())) {
            string had = File.Exists(notes) && File.Exists(file) ? File.ReadAllText(notes) : "";
            if (had == tag) return Tuple.Create(File.ReadAllBytes(file), revision);
            if (kept) return Tuple.Create(had == "" ? new byte[0] : File.ReadAllBytes(file), "older");
            Directory.CreateDirectory(folder);
            string fresh = file + ".new";
            File.WriteAllBytes(fresh, new byte[0]);
            using (var p = Process.Start(new ProcessStartInfo(renderer, "live \"" + source.Path + "\" \"" + fresh + "\"") {
                WorkingDirectory = source.Work, UseShellExecute = false, CreateNoWindow = true })) {
                p.WaitForExit();
                if (p.ExitCode != 0) throw new IOException("Blood could not make the model");
            }
            File.Delete(notes);
            File.Delete(file);
            File.Move(fresh, file);
            File.WriteAllText(notes, tag);
            return Tuple.Create(File.ReadAllBytes(file), revision);
        }
    }
    static string Stamp(Source source) {
        return "\nX-Revision: " + source.Revision + "\nX-Revision-Utc: " + source.Stamp.ToString("o");
    }

    void Scan() {
        dirty = false;
        string problem = null;
        try {
            if (follow) foreach (string job in Directory.GetFiles(folder, "*.open")) {
                var request = File.ReadAllLines(job);
                if (request.Length == 2) opened[request[0]] = request[1];
                File.Delete(job);
            }
            var files = (follow ? opened.Keys.Select(p => new FileInfo(p)).Where(f => f.Exists) : new DirectoryInfo(folder).GetFiles())
                .Where(f => Source.Is(f, ".png") || Source.Is(f, ".json") || (follow && Source.Is(f, ".py")))
                .Where(f => follow || !f.Name.EndsWith("_preview.png", StringComparison.OrdinalIgnoreCase) ||
                    !File.Exists(f.FullName.Substring(0, f.FullName.Length - "_preview.png".Length) + ".json"))
                .OrderBy(f => f.Name).ToArray();
            foreach (string gone in sources.Keys.Except(files.Select(f => f.FullName), StringComparer.OrdinalIgnoreCase).ToArray())
                sources.Remove(gone);
            foreach (var file in files) {
                Source old;
                DateTime skip;
                sources.TryGetValue(file.FullName, out old);
                if (old != null && !old.Stale) continue;
                if (ignored.TryGetValue(file.FullName, out skip) && skip == file.LastWriteTimeUtc) continue;
                try {
                    var next = Source.Read(file, follow ? opened[file.FullName] : work);
                    if (next == null) { ignored[file.FullName] = file.LastWriteTimeUtc; sources.Remove(file.FullName); continue; }
                    if (old != null) next.Pictures = old.Pictures;
                    if (old != null && next.Project) next.Poses = old.Poses;
                    sources[file.FullName] = next;
                } catch (Exception ex) {
                    if (!(ex is IOException || ex is ArgumentException || ex is InvalidOperationException ||
                          ex is UnauthorizedAccessException)) throw;
                    // Usually a file still being written. The next scan reads it again.
                    problem = file.Name + ": " + ex.Message;
                    dirty = true;
                }
            }
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var items = sources.Values.OrderBy(s => Path.GetFileName(s.Path), StringComparer.OrdinalIgnoreCase).Select(s => {
                var references = s.References();
                foreach (dynamic r in references) seen.Add((string)r.path);
                return new { path = s.Path, name = s.Name, project = s.Project, strip = s.Strip, poses = s.Poses, revision = s.Revision,
                    changedUtc = s.Stamp.ToString("o"), references };
            }).ToArray();
            pictures = seen;
            string next2 = json.Serialize(new { type = "state", linked = thread != null, folder, problem, items, notes = Notes() });
            if (next2 == state) return;
            state = next2;
            if (web.CoreWebView2 != null) web.CoreWebView2.PostWebMessageAsJson(state);
        } catch (IOException) { dirty = true; }
          catch (UnauthorizedAccessException) { dirty = true; }
    }

    object[] Notes() {
        var found = new SortedDictionary<string,object>(StringComparer.Ordinal);
        foreach (bool done in new[] { false, true }) {
            var files = new DirectoryInfo(done ? Path.Combine(inbox, "addressed") : inbox);
            if (!files.Exists) continue;
            foreach (var file in files.GetFiles("*.json").OrderByDescending(f => f.Name, StringComparer.Ordinal).Take(200)) {
                string id = Path.GetFileNameWithoutExtension(file.Name);
                Note note;
                if (!notes.TryGetValue(id, out note)) {
                    try { note = new Note { Data = json.Deserialize<Dictionary<string,object>>(File.ReadAllText(file.FullName)) }; }
                    catch (ArgumentException) { continue; }
                    catch (InvalidOperationException) { continue; }
                    if (note.Data == null) continue;
                    object drawn;
                    if (note.Data.TryGetValue("strokes", out drawn)) note.Around = Source.Around(drawn as System.Collections.IEnumerable);
                    notes[id] = note;
                }
                note.Image = Path.ChangeExtension(file.FullName, ".png");
                // The folder moves separately from the JSON, so it can lag behind.
                note.Folder = Path.ChangeExtension(file.FullName, ".files");
                if (!Directory.Exists(note.Folder)) note.Folder = Path.Combine(inbox, id + ".files");
                object attached;
                if (note.Files == null) note.Files = !note.Data.TryGetValue("attachments", out attached) || attached == null ? new string[0]
                    : ((System.Collections.IEnumerable)attached).Cast<object>().Select(a => Path.GetFileName(Convert.ToString(a))).ToArray();
                Func<string,object> get = key => { object value; note.Data.TryGetValue(key, out value); return value; };
                var strokes = get("strokes") as System.Collections.ICollection;
                found[id] = new { id, done, delivery = !done && thread != null && untold.Contains(id) ? delivery : null, source = get("source"), priority = get("priority"), text = get("note"),
                    createdUtc = get("createdUtc"), degrees = get("degrees"), pitch = get("pitch"), pose = get("pose"),
                    marks = strokes == null ? 0 : strokes.Count, around = note.Around,
                    files = note.Files.Select(name => new { name, picture = Picture(name) != null }) };
            }
        }
        return found.Values.ToArray();
    }

    string AddReference(Source source, Dictionary<string,object> input) {
        int yaw = Convert.ToInt32(input["yaw"]), pitch = Convert.ToInt32(input["pitch"]);
        string references = source.Path + ".refs";
        if ((bool)input["taken"]) {
            Directory.CreateDirectory(references);
            Process.Start("explorer.exe", "\"" + references + "\"");
            return "taken";
        }
        using (var dialog = new OpenFileDialog {
            Title = "Reference for " + source.Name + " at yaw " + yaw + "°, pitch " + pitch + "°",
            Filter = "Pictures and drawings|*.png;*.jpg;*.jpeg"
        }) {
            if (dialog.ShowDialog(this) != DialogResult.OK) return "cancelled";
            using (new Bitmap(dialog.FileName)) { }
            Directory.CreateDirectory(references);
            File.Copy(dialog.FileName, Path.Combine(references, yaw + "_" + pitch + Path.GetExtension(dialog.FileName)));
        }
        dirty = true;
        return "added";
    }

    static byte[] Bytes(Stream content) {
        var copy = new MemoryStream();
        if (content != null) content.CopyTo(copy); // An empty file has no content at all.
        return copy.ToArray();
    }
    // Returns the name it was saved under. Dropped names can repeat, or be unusable on disk.
    static string Attach(string folder, string wanted, byte[] content) {
        string name = String.Concat((wanted ?? "").Select(c => Path.GetInvalidFileNameChars().Contains(c) ? '_' : c)).Trim(' ', '.');
        string stem = Path.GetFileNameWithoutExtension(name), extension = Path.GetExtension(name);
        if (extension.Length > 20) { stem = name; extension = ""; }
        if (stem.Length > 80) stem = stem.Substring(0, 80);
        // Windows reserves CON, NUL, COM1 and the like, whatever the extension.
        if (stem.Length == 0 || System.Text.RegularExpressions.Regex.IsMatch(stem, @"^(con|prn|aux|nul|com\d|lpt\d)(\.|$)",
            System.Text.RegularExpressions.RegexOptions.IgnoreCase)) stem = "file " + stem;
        Directory.CreateDirectory(folder);
        name = stem.TrimEnd() + extension;
        for (int n = 2; File.Exists(Path.Combine(folder, name)); n++) name = stem.TrimEnd() + " (" + n + ")" + extension;
        File.WriteAllBytes(Path.Combine(folder, name), content);
        return name;
    }
    // The type of a picture the page can show, or null.
    static string Picture(string name) {
        switch (Path.GetExtension(name).ToLowerInvariant()) {
            case ".png": return "image/png";
            case ".jpg": case ".jpeg": return "image/jpeg";
            case ".gif": return "image/gif";
            case ".webp": return "image/webp";
            case ".bmp": return "image/bmp";
            case ".avif": return "image/avif";
            case ".svg": return "image/svg+xml";
            default: return null;
        }
    }

    // The page has already drawn the marks into the PNG.
    string Save(Dictionary<string,object> f) {
        Directory.CreateDirectory(inbox);
        string id = (string)f["id"];
        if (!saving.Contains(id)) throw new ArgumentException("Not a note being saved");
        string root = Path.Combine(inbox, id);
        File.WriteAllBytes(root + ".png", Convert.FromBase64String((string)f["png"]));
        File.WriteAllText(root + ".tmp", json.Serialize(new { name = f["name"], source = f["source"], revisionUtc = f["revisionUtc"],
            createdUtc = DateTime.UtcNow.ToString("o"), priority = f["priority"], thread, note = f["note"],
            frame = f["frame"], frames = f["frames"], degrees = f["degrees"], pitch = f["pitch"], pose = f["pose"], reference = f["reference"],
            strokes = f["strokes"], image = id + ".png",
            attachments = ((System.Collections.IEnumerable)f["attachments"]).Cast<string>().Select(name => id + ".files/" + Path.GetFileName(name)) }));
        File.Move(root + ".tmp", root + ".json");
        saving.Remove(id);
        if (thread != null) { untold.Add(id); KeepUntold(); }
        return id;
    }
    // T3 only queues a message for a busy thread and never takes it back, even once the agent has handled the note.
    // So notes are held here until the thread is free, and whatever is still in the inbox then goes as one message.
    void Tell() {
        if (thread == null || telling != null || DateTime.UtcNow < nextTell) return;
        if (untold.RemoveWhere(id => !File.Exists(Path.Combine(inbox, id + ".json"))) > 0) KeepUntold();
        if (untold.Count == 0) return;
        var ids = untold.ToArray();
        telling = Task.Run(() => {
            try {
                string found = Availability();
                if (found == "free") { Notify(); return "sent"; }
                return found;
            } catch (Exception) { return "failed"; }
        });
        telling.ContinueWith(done => {
            telling = null;
            delivery = done.Result;
            if (delivery == "sent") { untold.ExceptWith(ids); KeepUntold(); delivery = "sending"; }
            nextTell = DateTime.UtcNow.AddSeconds(delivery == "sending" ? 0 : 10);
            dirty = true;
        }, TaskScheduler.FromCurrentSynchronizationContext());
    }
    // Kept on disk, so a note is still sent if this window stops first.
    void KeepUntold() { File.WriteAllLines(Path.Combine(inbox, "untold.txt"), untold); }
    // A closed window cannot wait for the thread, so T3's queue takes over.
    void TellBeforeClosing() {
        if (thread == null) return;
        if (telling != null && telling.Wait(60000)) {
            delivery = telling.Result;
            if (delivery == "sent") untold.Clear();
        }
        untold.RemoveWhere(id => !File.Exists(Path.Combine(inbox, id + ".json")));
        if (untold.Count > 0 && delivery != "asking") {
            try { Notify(); untold.Clear(); } catch (Exception) { }
        }
        if (Directory.Exists(inbox)) KeepUntold();
    }
    // "free", "busy", or "asking" when a message would be taken as the answer to the agent's question.
    string Availability() {
        var reply = new JavaScriptSerializer { MaxJsonLength = Int32.MaxValue }
            .Deserialize<Dictionary<string,object>>(T3("show " + thread + " --messages 0 --json", ""));
        var now = (Dictionary<string,object>)reply["thread"];
        if (Convert.ToInt32(now["pendingRequestCount"]) > 0) return "asking";
        bool ended = new[] { "idle", "completed", "interrupted", "failed", "cancelled", "rolled_back" }.Contains((string)now["status"]);
        return now["activeRunId"] == null && ended ? "free" : "busy";
    }
    void Notify() {
        T3("send " + thread + " -", "New Blood Review feedback. In this inbox, open every review JSON, its adjacent marked PNG and every file under its attachments. " +
            "Address Urgent, High, Normal, then Low. " +
            "Move handled pairs, with their .files folder, into an addressed subfolder. Inbox: " + inbox);
    }
    // Only the parsed GUID enters the shell. Paths go through standard input.
    static string T3(string command, string input) {
        var start = new ProcessStartInfo("cmd.exe", "/d /c t3.cmd thread " + command) {
            WorkingDirectory = Environment.GetFolderPath(Environment.SpecialFolder.System),
            UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true,
            RedirectStandardOutput = true, StandardOutputEncoding = Encoding.UTF8
        };
        using (var p = Process.Start(start)) {
            var output = p.StandardOutput.ReadToEndAsync();
            var bytes = Encoding.UTF8.GetBytes(input);
            p.StandardInput.BaseStream.Write(bytes, 0, bytes.Length);
            p.StandardInput.Close();
            // On a loaded computer T3 can take over 15 seconds. Giving up early would send the message twice.
            if (!p.WaitForExit(60000)) throw new IOException("T3 timed out");
            if (p.ExitCode != 0) throw new IOException("Check t3.cmd and the launch thread");
            return output.Result;
        }
    }

    [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr icon);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
    protected override void OnHandleCreated(EventArgs e) {
        base.OnHandleCreated(e);
        // Keep the system caption buttons and Snap Layouts, in the page's own grey.
        int on = dark ? 1 : 0, caption = ColorTranslator.ToWin32(BackColor);
        DwmSetWindowAttribute(Handle, 20, ref on, 4);
        DwmSetWindowAttribute(Handle, 35, ref caption, 4);
    }
    // The same cube as ui/src/components/brand.tsx.
    static Icon Mark() {
        using (var image = new Bitmap(68, 68))
        using (var g = Graphics.FromImage(image))
        using (var shape = new GraphicsPath())
        using (var fill = new SolidBrush(Color.FromArgb(139, 69, 232)))
        using (var pen = new Pen(Color.White, 2.2f) { LineJoin = LineJoin.Round }) {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.ScaleTransform(2, 2);
            foreach (var corner in new[] { new[] { 0, 0, 180 }, new[] { 16, 0, 270 }, new[] { 16, 16, 0 }, new[] { 0, 16, 90 } })
                shape.AddArc(corner[0], corner[1], 17, 17, corner[2], 90);
            g.FillPath(fill, shape);
            g.DrawPolygon(pen, new[] { new Point(17,7), new Point(26,12), new Point(26,22), new Point(17,27), new Point(8,22), new Point(8,12) });
            g.DrawLines(pen, new[] { new Point(8,12), new Point(17,17), new Point(26,12) });
            g.DrawLine(pen, 17, 17, 17, 27);
            IntPtr handle = image.GetHicon();
            try { return (Icon)Icon.FromHandle(handle).Clone(); }
            finally { DestroyIcon(handle); }
        }
    }

    [STAThread]
    static void Main(string[] args) {
        SetProcessDpiAwarenessContext(new IntPtr(-4)); // Per monitor, version 2.
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        if (args.Length == 2 && args[0] == "--follow") {
            Guid thread;
            string key = Guid.TryParse(Environment.GetEnvironmentVariable("T3CODE_THREAD_ID"), out thread)
                ? thread.ToString() : "local";
            string folder = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, ".review", key);
            Directory.CreateDirectory(folder);
            string job = Path.Combine(folder, Guid.NewGuid().ToString("N"));
            File.WriteAllLines(job + ".tmp", new[] { Path.GetFullPath(args[1]), Environment.CurrentDirectory });
            File.Move(job + ".tmp", job + ".open");
            // The running viewer picks up additional projects from this thread's queue.
            FileStream owner;
            try { owner = File.Open(Path.Combine(folder, "viewer.lock"), FileMode.OpenOrCreate, FileAccess.Write, FileShare.None); }
            catch (IOException) { return; }
            using (owner) Application.Run(new Review(folder, key, true));
            return;
        }
        Application.Run(new Review(args.Length > 0 ? args[0] : Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "live"),
            args.Length > 1 ? args[1] : Environment.GetEnvironmentVariable("T3CODE_THREAD_ID")));
    }
}
