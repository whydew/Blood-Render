// Blood has no WinForms bindings. This Windows host handles live PNG display,
// pointer input and desktop thread notifications. Blood renders every view.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

// Only the active mesh stays resident. A changed project or mesh starts a fresh worker.
sealed class OrbitRenderer : IDisposable {
    Process worker;
    public Dictionary<string,string> Pictures { get; private set; }
    string project, directory;
    DateTime revision, meshRevision;
    readonly Stopwatch idle = new Stopwatch();
    byte[] pixels;
    public void ReleaseIdle() {
        if (worker != null && idle.ElapsedMilliseconds > 5000) Dispose();
    }
    public void Dispose() {
        if (worker == null) return;
        worker.StandardInput.Close();
        worker.Dispose();
        worker = null;
    }
    public Bitmap Frame(FileInfo file, DateTime meshStamp, int yaw, int pitch, bool drag, string renderer, string work) {
        if (worker == null || worker.HasExited || project != file.FullName || directory != work ||
            revision != file.LastWriteTimeUtc || meshRevision != meshStamp) {
            Dispose();
            var start = new ProcessStartInfo(renderer, "review-stream \"" + file.FullName + "\" --pictures") {
                WorkingDirectory = work, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true
            };
            worker = Process.Start(start);
            // Read the model's source map once, before requesting any binary frames.
            string header = worker.StandardOutput.ReadLine();
            if (header == null) throw new IOException("Blood did not return the model's picture list");
            Pictures = new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(header);
            project = file.FullName; directory = work;
            revision = file.LastWriteTimeUtc; meshRevision = meshStamp;
        }
        int size = drag ? 384 : 640;
        int bytes = size * size * 3;
        if (pixels == null || pixels.Length < bytes) pixels = new byte[bytes];
        worker.StandardInput.WriteLine("yaw:" + yaw + ":" + pitch + (drag ? ":drag" : ""));
        worker.StandardInput.Flush();
        for (int offset = 0; offset < bytes;) {
            int n = worker.StandardOutput.BaseStream.Read(pixels, offset, bytes - offset);
            if (n == 0) throw new IOException("Blood exited before returning a frame");
            offset += n;
        }
        var image = new Bitmap(size, size, PixelFormat.Format24bppRgb);
        var data = image.LockBits(new Rectangle(0, 0, size, size), ImageLockMode.WriteOnly, image.PixelFormat);
        try { System.Runtime.InteropServices.Marshal.Copy(pixels, 0, data.Scan0, bytes); }
        finally { image.UnlockBits(data); }
        idle.Restart();
        return image;
    }
}

class Item : IDisposable {
    public string Path, Name, Mesh, Note = "";
    public string ReferencePath;
    public bool HideReferences;
    public Dictionary<string,string> Pictures;
    public bool PreferBody;
    public double Yaw { get { return Frame * 360.0 / Count; } }
    public DateTime Stamp, MeshStamp;
    public int Requested, Pitch, RequestedPitch;
    public Item Snapshot;
    public bool Project { get { return !Path.EndsWith(".png", StringComparison.OrdinalIgnoreCase); } }
    public Bitmap Image;
    public int Count, Frame, Priority = 1;
    public float Zoom = 1, X, Y;
    public List<List<PointF>> Marks = new List<List<PointF>>();
    public bool Draft { get { return Note.Length > 0 || Marks.Count > 0 || Snapshot != null; } }
    public int Width { get { return Project ? Image.Width : Image.Width / Count; } }
    public Rectangle Source { get { return new Rectangle(Project ? 0 : Frame * Width, 0, Width, Image.Height); } }
    public void Dispose() { Image.Dispose(); if (Snapshot != null) Snapshot.Dispose(); }

    public void Replace(Item next) {
        if (Draft && Snapshot == null) {
            Snapshot = (Item)MemberwiseClone();
            Marks = new List<List<PointF>>();
        } else Image.Dispose();
        Image = next.Image; Stamp = next.Stamp; Mesh = next.Mesh; MeshStamp = next.MeshStamp;
        Frame = next.Project ? next.Frame : (int)Math.Round((double)Frame * next.Count / Count) % next.Count;
        Count = next.Count; Name = next.Name; Pitch = next.Pitch; Pictures = next.Pictures;
    }

    public static Item Render(FileInfo file, int angle, int pitch, string renderer, string work, OrbitRenderer orbit, bool drag) {
        var data = file.Extension.Equals(".py", StringComparison.OrdinalIgnoreCase)
            ? new Dictionary<string,object> { { "schema", "human_blood.project/v1" }, { "name", System.IO.Path.GetFileNameWithoutExtension(file.Name) } }
            : new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(File.ReadAllText(file.FullName));
        if (data == null || !data.ContainsKey("schema") || data["schema"] as string != "human_blood.project/v1") return null;
        string mesh = data.ContainsKey("base_mesh") ? data["base_mesh"] as string : null;
        if (!String.IsNullOrEmpty(mesh)) mesh = System.IO.Path.Combine(work, mesh);
        var stamp = String.IsNullOrEmpty(mesh) ? DateTime.MinValue : File.GetLastWriteTimeUtc(mesh);
        var item = new Item { Path = file.FullName, Stamp = file.LastWriteTimeUtc,
            Image = orbit.Frame(file, stamp, angle, pitch, drag, renderer, work),
            Pictures = orbit.Pictures,
            Name = data.ContainsKey("name") ? data["name"] as string : null,
            Mesh = mesh, MeshStamp = stamp, Pitch = pitch, RequestedPitch = pitch,
            Frame = angle, Requested = angle, Count = 360 };
        if (String.IsNullOrWhiteSpace(item.Name)) item.Name = System.IO.Path.GetFileNameWithoutExtension(file.Name);
        return item;
    }

    public static Item Read(FileInfo file) {
        const string suffix = "_turntable_strip";
        string name = System.IO.Path.GetFileNameWithoutExtension(file.Name);
        bool strip = name.EndsWith(suffix, StringComparison.OrdinalIgnoreCase);
        using (var input = file.Open(FileMode.Open, FileAccess.Read, FileShare.Read))
        using (var src = new Bitmap(input)) {
            int width = strip ? src.Height * 5 / 8 : src.Width;
            if (width < 1 || src.Width % width != 0) throw new InvalidDataException();
            return new Item { Path = file.FullName, Stamp = file.LastWriteTimeUtc,
                Name = strip ? name.Substring(0, name.Length - suffix.Length) : name,
                Image = new Bitmap(src), Count = src.Width / width };
        }
    }

    public void Draw(Graphics g, RectangleF target) {
        g.DrawImage(Image, target, Source, GraphicsUnit.Pixel);
        g.SmoothingMode = SmoothingMode.AntiAlias;
        float scale = target.Width / Width;
        using (var edge = new Pen(Color.FromArgb(180, 20, 10, 10), 5))
        using (var line = new Pen(Color.FromArgb(255, 99, 70), 3)) {
            edge.LineJoin = line.LineJoin = LineJoin.Round;
            foreach (var stroke in Marks) {
                if (stroke.Count < 2) continue;
                var points = stroke.Select(p => new PointF(target.X + p.X * scale, target.Y + p.Y * scale)).ToArray();
                g.DrawLines(edge, points);
                g.DrawLines(line, points);
            }
        }
    }

    public string Save(string inbox, string priority, string thread) {
        Directory.CreateDirectory(inbox);
        string id = DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fff") + "-" + Guid.NewGuid().ToString("N");
        string root = System.IO.Path.Combine(inbox, id);
        using (var shot = new Bitmap(Width, Image.Height))
        using (var g = Graphics.FromImage(shot)) {
            Draw(g, new RectangleF(0, 0, Width, Image.Height));
            shot.Save(root + ".png", ImageFormat.Png);
        }
        var entry = new { name = Name, source = Path, revisionUtc = Stamp.ToString("o"),
            createdUtc = DateTime.UtcNow.ToString("o"), priority, thread, note = Note.Trim(),
            frame = Frame, frames = Count, degrees = Yaw, pitch = Pitch, reference = ReferencePath,
            strokes = Marks.Select(line => line.Select(p => new[] { p.X, p.Y }).ToArray()).ToArray(),
            image = id + ".png" };
        File.WriteAllText(root + ".tmp", new JavaScriptSerializer().Serialize(entry));
        File.Move(root + ".tmp", root + ".json");
        return root + ".json";
    }
}

class Stage : Control {
    public Item Item;
    public string Mode = "Rotate";
    public Action Changed;
    public bool Rotating { get { return drag == "Rotate"; } }
    public bool Drawing { get { return drag == "Draw"; } }
    Point start;
    float x, y;
    int frame, pitch;
    string drag;
    public Stage() {
        DoubleBuffered = true;
        BackColor = Color.FromArgb(32, 29, 52);
        MouseEnter += delegate { if (!(FindForm().ActiveControl is TextBox)) Focus(); };
    }
    RectangleF Target {
        get {
            float s = Math.Min((float)Width / Item.Width, (float)Height / Item.Image.Height) * Item.Zoom;
            float w = Item.Width * s, h = Item.Image.Height * s;
            return new RectangleF((Width - w)/2 + Item.X, (Height - h)/2 + Item.Y, w, h);
        }
    }
    // Extend the studio backdrop into the gutters without changing the saved frame.
    void Backdrop(Graphics g, RectangleF t) {
        if (t.Left <= 0 && t.Right >= Width) return;
        var old = g.InterpolationMode;
        var offset = g.PixelOffsetMode;
        g.InterpolationMode = InterpolationMode.NearestNeighbor;
        g.PixelOffsetMode = PixelOffsetMode.Half;
        g.DrawImage(Item.Image, new RectangleF(0,t.Y,Width,t.Height), new RectangleF(0,0,1,Item.Image.Height), GraphicsUnit.Pixel);
        g.PixelOffsetMode = offset;
        g.InterpolationMode = old;
    }
    void Compass(Graphics g) {
        double yaw = Item.Frame*Math.PI/180, pitch = Item.Pitch*Math.PI/180;
        double c = Math.Cos(yaw), s = Math.Sin(yaw), p = Math.Sin(pitch);
        var origin = new Point(Width-56,55);
        using (var shade = new SolidBrush(Color.FromArgb(154,22,19,39))) g.FillEllipse(shade,origin.X-39,16,78,78);
        Axis(g,origin,-c,s*p,"X",Color.FromArgb(255,141,164));
        Axis(g,origin,s,c*p,"Y",Color.FromArgb(120,232,194));
        Axis(g,origin,0,-Math.Cos(pitch),"Z",Color.FromArgb(160,187,255));
    }
    void Axis(Graphics g, Point center, double x, double y, string label, Color color) {
        var tip = new Point(center.X+(int)Math.Round(26*x),center.Y+(int)Math.Round(26*y));
        using (var pen = new Pen(color,2))
        using (var brush = new SolidBrush(color)) {
            g.DrawLine(pen,center,tip);
            g.FillEllipse(brush,tip.X-8,tip.Y-8,16,16);
            TextRenderer.DrawText(g,label,Font,new Rectangle(tip.X-9,tip.Y-9,18,18),Theme.Base,
                TextFormatFlags.NoPadding | TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
        }
    }
    protected override void OnPaint(PaintEventArgs e) {
        if (Item != null) {
            var target = Target;
            if (Item.Project) Backdrop(e.Graphics,target);
            Item.Draw(e.Graphics, target);
            if (Item.Project && Mode != "Draw") Compass(e.Graphics);
            if (Item.Snapshot != null) {
                var snap = Item.Snapshot;
                float scale = 130f / Math.Max(snap.Width, snap.Image.Height);
                snap.Draw(e.Graphics, new RectangleF(12, 12, snap.Width*scale, snap.Image.Height*scale));
            }
        }
        else TextRenderer.DrawText(e.Graphics, "Waiting for a Blood render", Font, ClientRectangle,
            ForeColor, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
    }
    public void ScaleAt(float factor, Point p) {
        if (Item == null) return;
        float z = Math.Max(.25f, Math.Min(16, Item.Zoom * factor));
        Item.X += (p.X - Width/2 - Item.X) * (1 - z/Item.Zoom);
        Item.Y += (p.Y - Height/2 - Item.Y) * (1 - z/Item.Zoom);
        Item.Zoom = z;
        Changed();
    }
    protected override void OnMouseWheel(MouseEventArgs e) {
        ScaleAt((float)Math.Pow(1.15, e.Delta / 120.0), e.Location);
    }
    PointF Pixel(Point p) {
        var t = Target;
        return new PointF(Math.Max(0, Math.Min(Item.Width, (p.X-t.X)*Item.Width/t.Width)),
            Math.Max(0, Math.Min(Item.Image.Height, (p.Y-t.Y)*Item.Image.Height/t.Height)));
    }
    protected override void OnMouseDown(MouseEventArgs e) {
        if (Item == null) return;
        Focus();
        start = e.Location; pitch = Item.RequestedPitch;
        x = Item.X; y = Item.Y; frame = Item.Project ? Item.Requested : Item.Frame;
        drag = e.Button == MouseButtons.Left ? Mode : "Pan";
        if (drag == "Rotate" && Item.Count == 1) drag = "Pan";
        if (drag == "Draw") {
            if (Item.Snapshot != null || !Target.Contains(start)) { drag = null; return; }
            Item.Marks.Add(new List<PointF> { Pixel(start) });
        }
        Capture = true;
    }
    protected override void OnMouseMove(MouseEventArgs e) {
        if (drag == null || Item == null) return;
        int dx = e.X - start.X;
        if (drag == "Pan") {
            Item.X = x + dx; Item.Y = y + e.Y - start.Y;
        } else if (drag == "Rotate" && Item.Marks.Count == 0) {
            if (Item.Project) {
                Item.Requested = ((frame + dx / 2) % 360 + 360) % 360;
                Item.RequestedPitch = ((pitch + (start.Y - e.Y) / 2 + 180) % 360 + 360) % 360 - 180;
            }
            else Item.Frame = ((frame + dx / 14) % Item.Count + Item.Count) % Item.Count;
        } else if (drag == "Draw") {
            var stroke = Item.Marks.Last();
            var p = Pixel(e.Location);
            if (p != stroke.Last()) stroke.Add(p);
        }
        Changed();
    }
    protected override void OnMouseCaptureChanged(EventArgs e) {
        if (Capture || drag == null) return;
        if (drag == "Draw" && Item != null && Item.Marks.Count > 0) {
            var r = Item.Marks.Last();
            if (r.Count < 2) Item.Marks.RemoveAt(Item.Marks.Count-1);
        }
        drag = null;
        Changed();
    }
}

// Always publish frame results on the window thread, including chained renders.
struct WindowTask<T> : System.Runtime.CompilerServices.INotifyCompletion {
    readonly Control window;
    readonly Task<T> task;
    public WindowTask(Control control, Func<T> work) { window = control; task = Task.Run(work); }
    public WindowTask<T> GetAwaiter() { return this; }
    public bool IsCompleted { get { return task.IsCompleted; } }
    public T GetResult() { return task.GetAwaiter().GetResult(); }
    public void OnCompleted(Action resume) {
        var control = window;
        task.ContinueWith(done => {
            try { control.BeginInvoke(resume); }
            catch (InvalidOperationException) { if (!control.IsDisposed) throw; }
        }, TaskScheduler.Default);
    }
}

static class Theme {
    public static readonly Color Base = Color.FromArgb(15, 14, 29), Surface = Color.FromArgb(25, 23, 44),
        Line = Color.FromArgb(57, 51, 81), Muted = Color.FromArgb(179, 173, 203),
        Ink = Color.FromArgb(245, 242, 255), Accent = Color.FromArgb(211, 162, 255);
    public static GraphicsPath Round(Rectangle r, int radius) {
        var path = new GraphicsPath();
        int d = radius * 2;
        path.AddArc(r.X, r.Y, d, d, 180, 90);
        path.AddArc(r.Right-d, r.Y, d, d, 270, 90);
        path.AddArc(r.Right-d, r.Bottom-d, d, d, 0, 90);
        path.AddArc(r.X, r.Bottom-d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }
}

class ReviewButton : Button {
    public bool Primary, Tab;
    public string Glyph;
    bool active, hover;
    public bool Active {
        get { return active; }
        set { if (active != value) { active = value; Invalidate(); } }
    }
    public ReviewButton() {
        FlatStyle = FlatStyle.Flat;
        FlatAppearance.BorderSize = 0;
        Cursor = Cursors.Hand;
        UseMnemonic = false;
        DoubleBuffered = true;
        AutoSize = false;
        Margin = new Padding(0,0,5,0);
        Height = 36;
    }
    protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hover = true; Invalidate(); }
    protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hover = false; Invalidate(); }
    protected override void OnPaint(PaintEventArgs e) {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Parent.BackColor);
        var rect = new Rectangle(1,1,Width-3,Height-3);
        if (rect.Width < 16 || rect.Height < 16) return;
        bool hot = hover && Enabled;
        var bg = active ? Color.FromArgb(66, 43, 100) : hot ? Theme.Line : Tab ? Parent.BackColor : Color.FromArgb(39, 36, 60);
        var fg = !Enabled ? (Primary ? Color.FromArgb(204,184,231) : Color.FromArgb(139,132,162)) : Primary || hot ? Color.White : active ? Theme.Accent : Theme.Ink;
        using (var shape = Theme.Round(rect, 8))
        using (var brush = new LinearGradientBrush(rect, Primary ? (Enabled ? Color.FromArgb(127,70,231) : Color.FromArgb(65,48,109)) : bg,
            Primary ? (Enabled ? Color.FromArgb(180,62,207) : Color.FromArgb(84,44,101)) : bg, 10f))
        using (var pen = new Pen(Focused && ShowFocusCues ? Theme.Ink : active ? Color.FromArgb(144,91,209) : hot ? Theme.Accent : bg)) {
            g.FillPath(brush, shape); g.DrawPath(pen, shape);
        }
        var label = rect;
        if (Glyph != null) {
            using (var icons = new Font("Segoe MDL2 Assets", 11)) {
                TextRenderer.DrawText(g, Glyph, icons, new Rectangle(9,0,22,Height), fg,
                    TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
            }
            label.X += 24; label.Width -= 28;
        }
        TextRenderer.DrawText(g, Text, Font, label, fg, TextFormatFlags.HorizontalCenter |
            TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
    }
}

class Brand : Control {
    public Brand() { DoubleBuffered = true; Dock = DockStyle.Left; Width = 205; }
    [DllImport("user32.dll")]
    static extern bool DestroyIcon(IntPtr icon);
    public static Icon WindowIcon() {
        using (var image = new Bitmap(36,36))
        using (var graphics = Graphics.FromImage(image)) {
            graphics.TranslateTransform(-17,0);
            Logo(graphics,18);
            IntPtr handle = image.GetHicon();
            try { return (Icon)Icon.FromHandle(handle).Clone(); }
            finally { DestroyIcon(handle); }
        }
    }
    protected override void OnPaint(PaintEventArgs e) {
        var g = e.Graphics;
        int y = Height/2;
        Logo(g,y);
        using (var font = new Font("Segoe UI", 14, FontStyle.Bold)) {
            TextRenderer.DrawText(g,"Blood",font,new Point(61,y-14),Theme.Ink);
            TextRenderer.DrawText(g,"Review",font,new Point(121,y-14),Theme.Accent);
        }
    }
    static void Logo(Graphics g, int y) {
        g.SmoothingMode = SmoothingMode.AntiAlias;
        using (var gradient = new LinearGradientBrush(new Rectangle(16,y-18,38,38),
            Color.FromArgb(215,115,255), Color.FromArgb(112,80,245), 60f))
        using (var shape = Theme.Round(new Rectangle(18,y-17,34,34), 10))
        using (var pen = new Pen(Color.White,1.6f)) {
            g.FillPath(gradient, shape);
            g.DrawPolygon(pen,new[]{new Point(35,y-10),new Point(44,y-5),new Point(44,y+5),
                new Point(35,y+10),new Point(26,y+5),new Point(26,y-5)});
            g.DrawLines(pen,new[]{new Point(26,y-5),new Point(35,y),new Point(44,y-5)});
            g.DrawLine(pen,35,y,35,y+10);
        }
    }
}

class NoteBox : Panel {
    public TextBox Editor;
    public NoteBox(TextBox editor) {
        Editor = editor;
        Padding = new Padding(13);
        Dock = DockStyle.Fill;
        DoubleBuffered = true;
        Editor.BackColor = Theme.Base; Editor.ForeColor = Theme.Ink;
        Editor.BorderStyle = BorderStyle.None;
        Controls.Add(Editor);
        var prompt = new Label { Text = "What should change?", ForeColor = Color.FromArgb(146,138,169),
            BackColor = Theme.Base, AutoSize = true, Location = new Point(12,13) };
        Controls.Add(prompt); prompt.BringToFront();
        prompt.Click += delegate { Editor.Focus(); };
        Editor.TextChanged += delegate { prompt.Visible = Editor.Text.Length == 0 && !Editor.Focused; };
        Editor.GotFocus += delegate { prompt.Hide(); };
        Editor.LostFocus += delegate { prompt.Visible = Editor.Text.Length == 0; };
        Editor.GotFocus += delegate { Invalidate(); };
        Editor.LostFocus += delegate { Invalidate(); };
        Click += delegate { Editor.Focus(); };
    }
    protected override void OnPaint(PaintEventArgs e) {
        if (Width < 24 || Height < 24) return;
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        using (var shape = Theme.Round(new Rectangle(1,1,Width-3,Height-3),10))
        using (var fill = new SolidBrush(Theme.Base))
        using (var border = new Pen(Editor.Focused ? Theme.Accent : Theme.Line)) {
            e.Graphics.FillPath(fill,shape); e.Graphics.DrawPath(border,shape);
        }
    }
}



// Match the rendered camera, including paths through either pole. The Windows
// host also displays turntable strips, which have no running Blood worker.
sealed class ReferenceView {
    public string Path, Label;
    public bool Body;
    public DateTime Stamp;
    double yaw, sinPitch, cosPitch;
    const double Rad = Math.PI / 180;
    static readonly string[] names = { "front", "right", "back", "left", "top", "bottom" };
    public static ReferenceView Parse(FileInfo file, string view = null) {
        if (!new[]{".png", ".jpg", ".jpeg"}.Contains(file.Extension, StringComparer.OrdinalIgnoreCase)) return null;
        string name = (view ?? System.IO.Path.GetFileNameWithoutExtension(file.Name)).ToLowerInvariant();
        bool body = name == "body" || name.StartsWith("body_");
        if (body) name = name == "body" ? "front" : name.Substring(5);
        if (name == "side") name = "right";
        if (name == "three") name = "45_0";
        int index = Array.IndexOf(names, name);
        int y = 0, p = 0;
        string label;
        if (index >= 0) {
            if (index < 4) y = 90 * index;
            else p = index == 4 ? 90 : -90;
            label = Char.ToUpperInvariant(name[0]) + name.Substring(1);
        } else {
            var parts = name.Split('_');
            if (parts.Length != 2 || !Int32.TryParse(parts[0], out y) || !Int32.TryParse(parts[1], out p)) return null;
            label = y + "° / " + p + "°";
        }
        return new ReferenceView { Path = file.FullName, Stamp = file.LastWriteTimeUtc, Label = label, Body = body,
            yaw = y*Rad, sinPitch = Math.Sin(p*Rad), cosPitch = Math.Cos(p*Rad) };
    }
    public static ReferenceView Closest(IEnumerable<ReferenceView> views, double yaw, double pitch, bool exact = false, bool body = false) {
        double s = Math.Sin(pitch*Rad), c = Math.Cos(pitch*Rad), best = -2;
        ReferenceView match = null;
        foreach (var view in views) {
            double score = s*view.sinPitch + c*view.cosPitch*Math.Cos(yaw*Rad - view.yaw);
            bool tie = Math.Abs(score-best) < 1e-10 && match != null && match.Body != body && view.Body == body;
            if (score > best + 1e-10 || tie) { best = score; match = view; }
        }
        return exact && best < 1 - 1e-10 ? null : match;
    }
    public Bitmap Read() {
        using (var src = new Bitmap(Path)) {
            double scale = Math.Min(1, 1440.0 / Math.Max(src.Width,src.Height));
            return new Bitmap(src, Math.Max(1,(int)(src.Width*scale)), Math.Max(1,(int)(src.Height*scale)));
        }
    }
}

class Review : Form {
    [DllImport("dwmapi.dll")]
    static extern int DwmSetWindowAttribute(IntPtr window, int attribute, ref int value, int size);
    protected override void OnHandleCreated(EventArgs e) {
        base.OnHandleCreated(e);
        // Retain the system caption buttons and Snap Layouts.
        int dark = 1, border = ColorTranslator.ToWin32(Theme.Line);
        int caption = ColorTranslator.ToWin32(Theme.Base), text = ColorTranslator.ToWin32(Theme.Ink);
        DwmSetWindowAttribute(Handle, 20, ref dark, 4);
        DwmSetWindowAttribute(Handle, 34, ref border, 4);
        DwmSetWindowAttribute(Handle, 35, ref caption, 4);
        DwmSetWindowAttribute(Handle, 36, ref text, 4);
    }
    readonly string folder, inbox, thread;
    readonly bool follow;
    readonly Dictionary<string,string> sources = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
    readonly string work = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, ".."));
    readonly OrbitRenderer orbit = new OrbitRenderer();
    readonly Stage stage = new Stage { Dock = DockStyle.Fill };
    readonly Panel comparison = new Panel { Dock = DockStyle.Right, Padding = new Padding(10,0,0,0) };
    readonly PictureBox picture = new PictureBox { Dock = DockStyle.Fill, SizeMode = PictureBoxSizeMode.Zoom };
    readonly Label referenceLabel = Caption("", 38, 10, Theme.Accent, true);
    readonly List<ReferenceView> views = new List<ReferenceView>();
    readonly Dictionary<ReferenceView, Bitmap> thumbnails = new Dictionary<ReferenceView, Bitmap>();
    ReferenceView wanted;
    bool reading;
    ReviewButton toggleReferences, addReference, switchSource;
    readonly FlowLayoutPanel tabs = Row(60), tools = Row(59);
    readonly TextBox note = new TextBox { Multiline = true, Dock = DockStyle.Fill, ScrollBars = ScrollBars.None };
    readonly string[] levelNames = { "Low", "Normal", "High", "Urgent" };
    readonly ReviewButton[] levels = new ReviewButton[4];
    readonly Label details = Caption("", 40, 9.5f, Theme.Muted);
    readonly Label live = Caption("Waiting", 36, 10, Color.FromArgb(108,227,188), true);
    readonly Label status = Caption("", 36, 9.5f, Theme.Muted);
    readonly Dictionary<string, Item> items = new Dictionary<string, Item>(StringComparer.OrdinalIgnoreCase);
    readonly FileSystemWatcher watcher;
    readonly Timer timer = new Timer { Interval = 16 };
    ReviewButton send, undo, rotate, draw;
    bool switching, loading, sending;
    volatile bool dirty = true;
    int ticks;
    Item current { get { return stage.Item; } }

    static FlowLayoutPanel Row(int h) {
        return new FlowLayoutPanel { Dock = DockStyle.Top, Height = h, WrapContents = false,
            AutoScroll = true, Padding = new Padding(12,10,0,0), BackColor = Theme.Base };
    }
    static Label Caption(string title, int height, float size, Color color, bool bold = false) {
        return new Label { Text = title, Dock = DockStyle.Top, Height = height, ForeColor = color,
            Font = new Font("Segoe UI", size, bold ? FontStyle.Bold : FontStyle.Regular),
            TextAlign = ContentAlignment.MiddleLeft, AutoEllipsis = true, UseMnemonic = false };
    }
    ReviewButton Add(Control row, string title, Action action, int width = 72, string glyph = null) {
        var b = new ReviewButton { Text = title, Width = width, Glyph = glyph, Tab = row == tabs };
        b.Click += delegate { action(); };
        row.Controls.Add(b);
        return b;
    }
    void SetPriority(int index) {
        if (current != null) current.Priority = index;
        for (int k = 0; k < levels.Length; k++) levels[k].Active = k == index;
    }
    Panel Feedback() {
        var side = new Panel { Dock = DockStyle.Right, Width = 288, BackColor = Theme.Surface,
            Padding = new Padding(19,12,19,17) };
        var heading = Caption("Feedback", 39, 15, Theme.Ink, true);
        var hint = Caption("Draw on the render or leave a note.", 32, 9.5f, Theme.Muted);
        var recipient = Caption("", 33, 9, Theme.Muted);
        recipient.Text = thread == null ? "Saved to the local inbox" : "Sends to the active T3 thread";
        recipient.TextAlign = ContentAlignment.MiddleCenter;
        recipient.Dock = DockStyle.Bottom;
        var compose = new NoteBox(note);
        var bottom = new Panel { Dock = DockStyle.Bottom, Height = 158 };
        var options = Row(54);
        options.BackColor = Theme.Surface;
        options.Padding = new Padding(0,4,0,0);
        options.AutoScroll = false;
        for (int k=0; k<levels.Length; k++) {
            int index = k;
            levels[k] = Add(options, levelNames[k], () => SetPriority(index), new[]{46,68,49,65}[k]);
            levels[k].Margin = new Padding(0,0,5,0);
            levels[k].Font = new Font("Segoe UI",9);
        }
        send = Add(bottom, thread == null ? "Save to inbox" : "Send to agent", Submit);
        send.Primary = true; send.Dock = DockStyle.Bottom; send.Height = 44;
        send.Font = new Font("Segoe UI", 10, FontStyle.Bold);
        bottom.Controls.Add(options);
        bottom.Controls.Add(Caption("PRIORITY", 42, 8.5f, Theme.Muted, true));
        side.Controls.Add(compose);
        side.Controls.Add(Caption("NOTE", 36, 8.5f, Theme.Muted, true));
        side.Controls.Add(hint); side.Controls.Add(heading);
        side.Controls.Add(bottom); side.Controls.Add(recipient);
        SetPriority(1);
        return side;
    }
    public Review(string path, string target, bool follow = false) {
        this.follow = follow;
        folder = Path.GetFullPath(path);
        inbox = Path.Combine(folder, "inbox");
        Guid id;
        thread = Guid.TryParse(target, out id) ? id.ToString() : null;
        Directory.CreateDirectory(folder);
        Text = "Blood Review";
        Icon = Brand.WindowIcon();
        Font = new Font("Segoe UI", 10);
        ForeColor = Theme.Ink;
        BackColor = Theme.Base;
        ClientSize = new Size(1180, 800);
        MinimumSize = new Size(990, 590);
        StartPosition = FormStartPosition.CenterScreen;
        var header = new Panel { Dock = DockStyle.Top, Height = 68, BackColor = Theme.Base };
        tabs.Dock = DockStyle.Fill; tabs.Padding = new Padding(8,15,0,0);
        header.Controls.Add(tabs);
        header.Controls.Add(new Brand());
        header.Controls.Add(live);
        live.Width = 105; live.Dock = DockStyle.Right;
        var canvas = new Panel { Dock = DockStyle.Fill, Padding = new Padding(14,0,14,0) };
        var bar = new Panel { Dock = DockStyle.Bottom, Height = 46, Padding = new Padding(0,5,0,5) };
        details.Dock = DockStyle.Fill;
        bar.Controls.Add(details);
        toggleReferences = Add(bar, "Hide reference", delegate {
            current.HideReferences = !current.HideReferences;
            MatchReference();
        }, 143);
        toggleReferences.Dock = DockStyle.Right;
        addReference = Add(bar, "+ Reference", AddReference, 118);
        addReference.Dock = DockStyle.Right;
        picture.BackColor = stage.BackColor;
        referenceLabel.Dock = DockStyle.None;
        referenceLabel.Size = new Size(198,30);
        referenceLabel.BackColor = Theme.Surface;
        referenceLabel.TextAlign = ContentAlignment.MiddleCenter;
        referenceLabel.Location = new Point(10,10);
        picture.Controls.Add(referenceLabel);
        switchSource = Add(picture, "Body", delegate {
            current.PreferBody = !current.PreferBody;
            MatchReference();
        }, 76);
        switchSource.Location = new Point(picture.Width-86,8);
        switchSource.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        comparison.Controls.Add(picture);
        canvas.Resize += delegate { comparison.Width = (canvas.ClientSize.Width - 28 + comparison.Padding.Left) / 2; };
        canvas.Controls.Add(stage); canvas.Controls.Add(comparison); canvas.Controls.Add(bar); canvas.Controls.Add(tools);
        details.TextAlign = ContentAlignment.MiddleLeft;
        tools.Padding = new Padding(0,6,0,0);
        status.BackColor = Theme.Surface; status.Padding = new Padding(15,0,0,0);
        status.TextAlign = ContentAlignment.MiddleLeft;
        Controls.Add(canvas); Controls.Add(Feedback()); Controls.Add(header); Controls.Add(status);
        status.Dock = DockStyle.Bottom;
        note.TextChanged += delegate {
            if (switching || current == null) return;
            current.Note = note.Text;
            if (current.Snapshot != null && current.Snapshot.Marks.Count == 0 && note.Text.Length == 0) {
                current.Snapshot.Dispose(); current.Snapshot = null;
            }
            UpdateView();
        };
        rotate = Add(tools, "Rotate", () => Mode("Rotate"), 97, "\uE7AD");
        Add(tools, "Pan", () => Mode("Pan"), 78, "\uE7C2");
        draw = Add(tools, "Draw", () => Mode("Draw"), 87, "\uEDFB");
        undo = Add(tools, "Undo", delegate {
            if (current.Snapshot != null) { current.Snapshot.Dispose(); current.Snapshot = null; }
            else current.Marks.RemoveAt(current.Marks.Count-1);
            UpdateView();
        }, 77, "\uE7A7");
        var minus = Add(tools, "−", () => Zoom(.8f), 37);
        minus.Margin = new Padding(13,0,4,0);
        Add(tools, "+", () => Zoom(1.25f), 37);
        Add(tools, "Fit", delegate {
            if (current != null) { current.X = current.Y = 0; current.Zoom = 1; UpdateView(); }
        });
        Add(tools, "Front", delegate {
            if (current == null || current.Marks.Count != 0) return;
            if (current.Project) current.Requested = current.RequestedPitch = 0;
            else current.Frame = 0;
            UpdateView();
        });

        stage.Changed = delegate {
            UpdateView();
            if (!loading && NeedsFrame()) Scan();
        };
        status.Text = "Watching  " + folder + (thread == null ? "   •   Local inbox only" : "   •   T3 launch thread");
        Mode("Rotate");
        watcher = new FileSystemWatcher(folder);
        watcher.Changed += Signal; watcher.Created += Signal; watcher.Deleted += Signal; watcher.Renamed += Signal;
        watcher.EnableRaisingEvents = true;
        timer.Tick += delegate {
            if (follow && ticks % 3 == 0) dirty = true;
            if (++ticks >= 60) {
                if (!loading) orbit.ReleaseIdle();
                RefreshReferences();
                dirty = true; ticks = 0;
            }
            if (NeedsFrame() || (current != null && ticks % 3 == 0 && !String.IsNullOrEmpty(current.Mesh) &&
                 File.GetLastWriteTimeUtc(current.Mesh) != current.MeshStamp)) dirty = true;
            if (dirty && !loading && !stage.Drawing) Scan();
        };
        timer.Start();
        FormClosing += delegate(object sender, FormClosingEventArgs e) {
            if (sending) { e.Cancel = true; return; }
            if (items.Values.Any(i => i.Draft))
                e.Cancel = MessageBox.Show("Discard unsent feedback?", Text, MessageBoxButtons.YesNo) != DialogResult.Yes;
        };
        FormClosed += delegate {
            timer.Dispose(); watcher.Dispose();
            stage.Item = null;
            ClearReferences();
            if (!loading) orbit.Dispose();
            foreach (var i in items.Values) i.Dispose();
        };
    }
    void Signal(object sender, FileSystemEventArgs e) { dirty = true; }
    void Zoom(float factor) { stage.ScaleAt(factor, new Point(stage.Width/2, stage.Height/2)); }
    void Mode(string mode) {
        stage.Mode = mode;
        stage.Cursor = mode == "Draw" ? Cursors.Cross : mode == "Pan" ? Cursors.Hand : Cursors.SizeAll;
        foreach (ReviewButton b in tools.Controls.OfType<ReviewButton>()) b.Active = b.Text == mode;
        UpdateView();
    }
    void AddReference() {
        var item = current;
        if (item == null) return;
        double yaw = Math.Round(item.Yaw);
        int pitch = item.Pitch;
        string angle = yaw + "_" + pitch;
        using (var dialog = new OpenFileDialog {
            Title = "Reference for " + item.Name + " at " + angle.Replace("_", "° / ") + "°",
            Filter = "Pictures and drawings|*.png;*.jpg;*.jpeg"
        }) {
            if (dialog.ShowDialog(this) != DialogResult.OK || current != item) return;
            try {
                string folder = item.Path + ".refs";
                string path = Path.Combine(folder, angle + Path.GetExtension(dialog.FileName));
                using (var check = new Bitmap(dialog.FileName)) { }
                Directory.CreateDirectory(folder);
                RefreshReferences();
                if (ReferenceView.Closest(views, yaw, pitch, true) != null) {
                    Process.Start("explorer.exe", "\"" + folder + "\"");
                    status.Text = "This angle already has a reference. Replace it in the opened folder.";
                    return;
                }
                File.Copy(dialog.FileName, path);
                item.HideReferences = false;
                RefreshReferences();
            } catch (Exception ex) {
                status.Text = "Could not add reference • " + ex.Message;
            }
        }
    }
    void ClearReferences() {
        picture.Image = null;
        wanted = null;
        views.Clear();
        foreach (var image in thumbnails.Values) image.Dispose();
        thumbnails.Clear();
    }
    void RefreshReferences() {
        if (current == null) return;
        var dir = new DirectoryInfo(current.Path + ".refs");
        try {
            var found = new List<ReferenceView>();
            if (current.Pictures != null) {
                foreach (var pair in current.Pictures) {
                    if (String.IsNullOrWhiteSpace(pair.Value)) continue;
                    string path;
                    try { path = Path.Combine(Path.GetDirectoryName(current.Path), pair.Value); }
                    catch (ArgumentException) { continue; }
                    if (!File.Exists(path)) continue;
                    var view = ReferenceView.Parse(new FileInfo(path), pair.Key);
                    if (view != null) found.Add(view);
                }
            }
            if (dir.Exists) found.AddRange(dir.GetFiles().OrderBy(f => f.Name, StringComparer.OrdinalIgnoreCase)
                .Select(f => ReferenceView.Parse(f)).Where(v => v != null));
            if (found.Count != views.Count || found.Where((v,n) => v.Path != views[n].Path ||
                v.Stamp != views[n].Stamp || v.Label != views[n].Label || v.Body != views[n].Body).Any()) {
                ClearReferences();
                views.AddRange(found);
            }
            MatchReference();
        } catch (IOException) { /* A directory rename will settle on the next scan. */ }
          catch (UnauthorizedAccessException) { status.Text = "Cannot read the reference folder."; }
    }
    void MatchReference() {
        var item = current;
        addReference.Enabled = item != null;
        toggleReferences.Visible = views.Count > 0;
        bool show = item != null && views.Count > 0 && !item.HideReferences;
        comparison.Visible = show;
        toggleReferences.Text = show ? "Hide reference" : "Show reference";
        var match = show ? ReferenceView.Closest(views, item.Yaw, item.Pitch, false, item.PreferBody) : null;
        if (match == null && item != null) item.ReferencePath = null;
        if (match == wanted) return;
        wanted = match;
        picture.Image = null;
        if (item != null) item.ReferencePath = null;
        if (match == null) return;
        switchSource.Visible = ReferenceView.Closest(views, item.Yaw, item.Pitch, false, !match.Body) != match;
        switchSource.Text = match.Body ? "Face" : "Body";
        referenceLabel.Text = (match.Body ? "Body" : "Reference") + "   ·   " + match.Label;
        Bitmap image;
        if (thumbnails.TryGetValue(match, out image)) {
            picture.Image = image;
            item.ReferencePath = match.Path;
        } else if (!reading) LoadReference(match);
    }
    async void LoadReference(ReferenceView view) {
        reading = true;
        try {
            var image = await new WindowTask<Bitmap>(this, view.Read);
            if (IsDisposed || !views.Contains(view)) { image.Dispose(); return; }
            if (thumbnails.Count >= 6) {
                var old = thumbnails.Keys.First(v => v != wanted);
                thumbnails[old].Dispose();
                thumbnails.Remove(old);
            }
            thumbnails.Add(view,image);
            if (wanted == view) {
                picture.Image = image;
                current.ReferencePath = view.Path;
            }
        } catch (Exception ex) {
            if (!(ex is IOException || ex is ArgumentException || ex is OutOfMemoryException ||
                  ex is UnauthorizedAccessException || ex is ExternalException)) throw;
            if (wanted == view) referenceLabel.Text = "Cannot read  " + Path.GetFileName(view.Path);
        } finally {
            reading = false;
            if (!IsDisposed && wanted != null && wanted != view && !thumbnails.ContainsKey(wanted)) LoadReference(wanted);
        }
    }
    void SelectItem(Item item) {
        ClearReferences();
        stage.Item = item;
        RefreshReferences();
        switching = true;
        note.Text = item == null ? "" : item.Note;
        SetPriority(item == null ? 1 : item.Priority);
        switching = false;
        foreach (ReviewButton b in tabs.Controls) b.Active = b.Tag == item;
        Text = item == null ? "Blood Review" : item.Name + "   •   Blood Review";
        UpdateView();
    }
    void UpdateView() {
        var i = current;
        MatchReference();
        note.Enabled = i != null;
        send.Enabled = !sending && i != null && (i.Snapshot != null || i.Marks.Count > 0 || !String.IsNullOrWhiteSpace(i.Note));
        undo.Enabled = i != null && (i.Snapshot != null || i.Marks.Count > 0);
        undo.Text = i != null && i.Snapshot != null ? "Drop snapshot" : "Undo";
        draw.Enabled = i != null && i.Snapshot == null;
        rotate.Enabled = i != null && i.Count > 1 && i.Marks.Count == 0;
        live.Text = i == null ? "Waiting" : "●   LIVE";
        undo.Width = i != null && i.Snapshot != null ? 136 : 77;
        undo.Glyph = i != null && i.Snapshot != null ? null : "\uE7A7";
        details.Text = i == null ? "" : String.Format("Zoom   {0:0}%       {1}       {2}", i.Zoom*100,
            i.Count == 1 ? "Still" : "Yaw   " + (i.Frame*360.0/i.Count).ToString("0.#") + "°" +
                (i.Project ? "       Pitch   " + i.Pitch + "°" : ""),
            i.Snapshot != null ? "Draft attached to previous frame" : "");
        stage.Invalidate();
    }
    bool NeedsFrame() {
        return current != null && current.Project && !stage.Drawing &&
            (current.Requested != current.Frame || current.RequestedPitch != current.Pitch ||
             (!stage.Rotating && current.Width != 640));
    }
    async void Scan() {
        loading = true; dirty = false;
        bool rendered = false;
        try {
            if (follow) {
                foreach (string job in Directory.GetFiles(folder, "*.open")) {
                    var request = File.ReadAllLines(job);
                    if (request.Length == 2) sources[request[0]] = request[1];
                    File.Delete(job);
                }
            }
            var files = (follow ? sources.Keys.Select(p => new FileInfo(p)).Where(f => f.Exists)
                                : new DirectoryInfo(folder).GetFiles())
                .Where(f => f.Extension.Equals(".png", StringComparison.OrdinalIgnoreCase) ||
                            f.Extension.Equals(".json", StringComparison.OrdinalIgnoreCase) || (follow && f.Extension.Equals(".py", StringComparison.OrdinalIgnoreCase)))
                .Where(f => follow || !f.Name.EndsWith("_preview.png", StringComparison.OrdinalIgnoreCase) ||
                    !File.Exists(f.FullName.Substring(0, f.FullName.Length - "_preview.png".Length) + ".json"))
                .OrderByDescending(f => current != null && f.FullName == current.Path).ThenBy(f => f.Name).ToArray();
            foreach (var old in items.Values.ToArray()) {
                if (old.Draft || stage.Capture || files.Any(f => f.FullName == old.Path)) continue;
                items.Remove(old.Path);
                tabs.Controls.Cast<Button>().First(b => b.Tag == old).Dispose();
                if (old == current) SelectItem(items.Values.FirstOrDefault());
                old.Dispose();
            }
            foreach (var f in files) {
                if (IsDisposed) break;
                Item i;
                items.TryGetValue(f.FullName, out i);
                int angle = i == null ? 0 : i.Requested;
                int pitch = i == null ? 0 : i.RequestedPitch;
                bool drag = i != null && current == i && stage.Rotating;
                if (i != null && i.Stamp == f.LastWriteTimeUtc && (!i.Project ||
                    (angle == i.Frame && pitch == i.Pitch && (drag || i.Width == 640) && (String.IsNullOrEmpty(i.Mesh) || File.GetLastWriteTimeUtc(i.Mesh) == i.MeshStamp)))) continue;
                bool project = !f.Extension.Equals(".png", StringComparison.OrdinalIgnoreCase);
                string cwd = follow ? sources[f.FullName] : work;
                Item next;
                try {
                    next = await new WindowTask<Item>(this, () => project ?
                        Item.Render(f, angle, pitch, Path.Combine(work, "human_blood.exe"), cwd, orbit, drag) : Item.Read(f));
                    if (next == null) continue;
                }
                catch (Exception ex) {
                    if (!(ex is IOException || ex is ArgumentException || ex is OutOfMemoryException ||
                          ex is InvalidDataException || ex is UnauthorizedAccessException || ex is InvalidOperationException ||
                          ex is System.ComponentModel.Win32Exception)) throw;
                    status.Text = "Waiting for " + f.Name + " • " + ex.Message;
                    continue;
                }
                if (IsDisposed || stage.Drawing) {
                    next.Dispose(); dirty = true; break;
                }
                if (i == null) {
                    items.Add(f.FullName, next);
                    Add(tabs, next.Name, () => SelectItem(next), Math.Min(240, Math.Max(104, TextRenderer.MeasureText(next.Name, Font).Width+36))).Tag = next;
                    if (current == null) SelectItem(next);
                } else {
                    bool renamed = i.Name != next.Name;
                    bool changed = i.Stamp != next.Stamp;
                    i.Replace(next);
                    rendered = current == i || rendered;
                    if (renamed) tabs.Controls.Cast<Button>().First(b => b.Tag == i).Text = i.Name;
                    if (current == i) {
                        if (changed) RefreshReferences();
                        if (renamed) Text = i.Name + "   •   Blood Review";
                        if (i.Snapshot != null && stage.Mode == "Draw") Mode("Pan");
                        else UpdateView();
                    }
                }
                if (status.Text.StartsWith("Waiting") || status.Text.StartsWith("Watching"))
                    status.Text = "Drag to orbit       /       Right-drag to pan       /       Scroll to zoom" +
                        (thread == null ? "    •    Local inbox only" : "");
            }
        } catch (IOException ex) { status.Text = ex.Message; }
          catch (UnauthorizedAccessException ex) { status.Text = ex.Message; }
        finally {
            loading = false;
            if (IsDisposed) orbit.Dispose();
            else if (rendered && NeedsFrame()) Scan();
        }
    }
    async void Submit() {
        string path;
        string level = levelNames[current.Priority];
        try {
            var draft = current.Snapshot ?? current;
            draft.Note = current.Note;
            path = draft.Save(inbox, level, thread);
        }
        catch (Exception ex) { status.Text = "Could not save • " + ex.Message; return; }
        if (current.Snapshot != null) { current.Snapshot.Dispose(); current.Snapshot = null; }
        current.Marks.Clear(); note.Clear(); dirty = true;
        sending = thread != null;
        UpdateView();
        if (!sending) { status.Text = "Saved locally • " + path; return; }
        status.Text = "Saved • notifying T3…";
        try {
            await new WindowTask<bool>(this, () => { Notify(path, level); return true; });
            status.Text = level + " priority • queued in T3 • " + Path.GetFileName(path);
        } catch (Exception ex) {
            status.Text = "Saved locally • T3 delivery unconfirmed • " + ex.Message;
        } finally { sending = false; UpdateView(); }
    }
    void Notify(string path, string level) {
        // Only the parsed GUID enters the shell. User content stays in the inbox.
        var start = new ProcessStartInfo("cmd.exe", "/d /c t3.cmd thread send " + thread + " -") {
            WorkingDirectory = Environment.GetFolderPath(Environment.SpecialFolder.System),
            UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true
        };
        using (var p = Process.Start(start)) {
            string message = "[" + level + " priority] Open this Blood review JSON and its adjacent marked PNG. " +
                "Check the same inbox for pending notes for this thread and address Urgent, High, Normal, then Low. " +
                "Move handled pairs into an addressed subfolder. Review file: " + path;
            var bytes = Encoding.UTF8.GetBytes(message);
            p.StandardInput.BaseStream.Write(bytes, 0, bytes.Length);
            p.StandardInput.Close();
            if (!p.WaitForExit(15000)) throw new IOException("T3 timed out");
            if (p.ExitCode != 0) throw new IOException("Check t3.cmd and the launch thread");
        }
    }
    [STAThread]
    static void Main(string[] args) {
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
