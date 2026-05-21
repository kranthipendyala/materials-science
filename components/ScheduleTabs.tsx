interface ScheduleDay {
  label: string;
  date: string;
  items: { time: string; event: string }[];
}

export default function ScheduleTabs({ days }: { days: ScheduleDay[] }) {
  if (!days || days.length === 0) return null;

  return (
    <div className="tabs cst">
      <ul className="tabs-navigation">
        {days.map((d, i) => (
          <li key={i} className={i === 0 ? "active" : ""}>
            <a href={`#event_${i + 1}`}>
              {d.label}<br /><span>{d.date}</span>
            </a>
          </li>
        ))}
      </ul>
      <div className="tabs-content no-bg CSTcontent">
        {days.map((d, i) => (
          <div key={i} className={`tab-pane${i === 0 ? " active" : ""}`} id={`event_${i + 1}`}>
            {d.items.map((item, j) => (
              <div key={j} className="row schedule-item">
                <div className="col-md-3 col-sm-6 col-xs-12">
                  <div className="time">{item.time}</div>
                </div>
                <div className="col-md-9 col-sm-6 col-xs-12">
                  <div className="text"><h3>{item.event}</h3></div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
